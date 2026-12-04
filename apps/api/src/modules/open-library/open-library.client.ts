import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { OpenLibraryBusyError, OpenLibraryRateLimiter } from "./rate-limit.js";

const BASE = "https://openlibrary.org";
/** Per attempt. A shopper is waiting: give up rather than hang. */
const TIMEOUT_MS = 6_000;
/** Attempts for a temporary failure (network error, 429, 5xx), with backoff between. */
const ATTEMPTS = 3;
const BACKOFF_MS = 500;
/** Longest Retry-After we honour inline; longer, every instance cools down and we fail. */
const MAX_RETRY_AFTER_MS = 2_000;
/** Cool-down after a 429 without a Retry-After. */
const DEFAULT_COOL_DOWN_MS = 10_000;
/**
 * Cool-down after a request timed out: Open Library is likely down, so for this long
 * every request fails at once (the caller shows the local catalog) instead of each
 * shopper waiting out three timeouts.
 */
const TIMEOUT_COOL_DOWN_MS = 30_000;
/** While it's down, the server itself checks this often whether it's back. */
const PROBE_EVERY_MS = 20_000;

/** Open Library didn't answer, or answered with an error (not "no such book"). */
export class OpenLibraryUnavailableError extends Error {}

/**
 * The API's only door to Open Library (docs/DATA_SOURCES.md): GETs, server-side only.
 *
 * - Identified: `Shelfwise/0.1 (+repo; OPEN_LIBRARY_CONTACT_EMAIL)` when the email is set,
 *   which allows 3 requests/s instead of 1. The email comes from the environment only.
 * - Rate-limited across instances (OpenLibraryRateLimiter, Redis), so the whole deployment
 *   stays under Open Library's limit, not each process.
 * - The same URL requested twice at once is fetched once (in-flight deduplication).
 * - Temporary failures (network, 429, 5xx) retry with exponential backoff and jitter; a
 *   429's Retry-After is honoured and shared with every instance as a cool-down.
 * - A timeout isn't retried: it starts a 30s cool-down, so an outage costs one shopper
 *   one timeout. While it lasts, a background check every 20s renews the cool-down, so no
 *   shopper waits on Open Library again until it answers.
 * - 404 is an answer (null), not a failure.
 *
 * Caching is the callers' (OpenLibraryProvider): they cache what they derived, smaller
 * than Open Library's raw responses.
 */
@Injectable()
export class OpenLibraryClient implements OnModuleDestroy {
  private readonly log = new Logger("OpenLibrary");
  private probe: NodeJS.Timeout | undefined;
  private readonly userAgent: string;
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    config: AppConfig,
    private readonly limiter: OpenLibraryRateLimiter,
  ) {
    const contact = config.env.OPEN_LIBRARY_CONTACT_EMAIL;
    this.userAgent = `Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop${contact ? `; ${contact}` : ""})`;
  }

  /** JSON at `path`, or null for a 404. Throws OpenLibraryUnavailableError otherwise. */
  getJson(path: string): Promise<unknown> {
    const running = this.inFlight.get(path);
    if (running) return running;
    const request = this.fetchWithRetry(path).finally(() => this.inFlight.delete(path));
    this.inFlight.set(path, request);
    return request;
  }

  private async fetchWithRetry(path: string): Promise<unknown> {
    let lastError = "";
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      try {
        await this.limiter.acquire();
      } catch (error) {
        if (error instanceof OpenLibraryBusyError) {
          throw new OpenLibraryUnavailableError(`Open Library busy: ${error.message}`);
        }
        throw error;
      }
      const result = await this.fetchOnce(path);
      if (result.kind === "ok") return result.body;
      lastError = result.message;
      if (result.kind === "fatal" || attempt === ATTEMPTS) break;
      if (result.retryAfterMs !== undefined) {
        // Tell every instance, then wait here only if it's short.
        await this.limiter.coolDown(result.retryAfterMs);
        if (result.timedOut) this.watchUntilBack();
        if (result.retryAfterMs > MAX_RETRY_AFTER_MS) break;
        continue; // acquire() waits out the cool-down
      }
      await sleep(BACKOFF_MS * 2 ** (attempt - 1) * (0.75 + Math.random() / 2));
    }
    this.log.warn(`${path.split("?")[0]}: ${lastError}`);
    throw new OpenLibraryUnavailableError(lastError);
  }

  /**
   * Open Library timed out: check in the background (not on a shopper's request) until it
   * answers again, renewing the cool-down each time it doesn't.
   */
  private watchUntilBack(): void {
    if (this.probe) return;
    const check = async () => {
      const back = await fetch(`${BASE}/search.json?q=a&limit=1&fields=key`, {
        headers: { "User-Agent": this.userAgent, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
        .then((res) => res.ok)
        .catch(() => false);
      if (back) {
        this.probe = undefined;
        this.log.log("Open Library answers again");
        return;
      }
      await this.limiter.coolDown(TIMEOUT_COOL_DOWN_MS);
      this.probe = setTimeout(() => void check(), PROBE_EVERY_MS).unref();
    };
    this.probe = setTimeout(() => void check(), PROBE_EVERY_MS).unref();
  }

  onModuleDestroy(): void {
    clearTimeout(this.probe);
  }

  private async fetchOnce(
    path: string,
  ): Promise<
    | { kind: "ok"; body: unknown }
    | { kind: "retry"; message: string; retryAfterMs?: number; timedOut?: boolean }
    | { kind: "fatal"; message: string }
  > {
    let res: Response;
    try {
      res = await fetch(`${BASE}${path}`, {
        headers: { "User-Agent": this.userAgent, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "follow",
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      return {
        kind: "retry",
        message: `Open Library unreachable: ${String(error)}`,
        ...(timedOut && { retryAfterMs: TIMEOUT_COOL_DOWN_MS, timedOut }),
      };
    }
    if (res.status === 404) return { kind: "ok", body: null };
    if (res.status === 429) {
      return {
        kind: "retry",
        message: "Open Library answered 429",
        retryAfterMs: retryAfterMs(res.headers.get("retry-after")) ?? DEFAULT_COOL_DOWN_MS,
      };
    }
    if (res.status >= 500) {
      const after = retryAfterMs(res.headers.get("retry-after"));
      return {
        kind: "retry",
        message: `Open Library answered ${res.status}`,
        ...(after !== undefined && { retryAfterMs: after }),
      };
    }
    if (!res.ok) return { kind: "fatal", message: `Open Library answered ${res.status}` };
    try {
      return { kind: "ok", body: await res.json() };
    } catch {
      return { kind: "fatal", message: "Open Library sent something that isn't JSON" };
    }
  }
}

/** `Retry-After` in seconds or as an HTTP date → ms; undefined when absent or unreadable. */
export function retryAfterMs(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1_000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
