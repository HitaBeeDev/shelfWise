import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { OpenLibraryBusyError, OpenLibraryRateLimiter } from "./rate-limit.js";

const BASE = "https://openlibrary.org";
/** Per attempt: a shopper is waiting. */
const TIMEOUT_MS = 6_000;
const ATTEMPTS = 3;
const BACKOFF_MS = 500;
/** Longer Retry-After values cool down every instance and fail the request. */
const MAX_RETRY_AFTER_MS = 2_000;
const DEFAULT_COOL_DOWN_MS = 10_000;
/**
 * After a timeout Open Library is likely down, so requests fail at once rather than each
 * shopper waiting out three timeouts.
 */
const TIMEOUT_COOL_DOWN_MS = 30_000;
const PROBE_EVERY_MS = 20_000;

export class OpenLibraryUnavailableError extends Error {}

/**
 * The only path to Open Library (docs/DATA_SOURCES.md). Rate-limited across instances so
 * the whole deployment stays under Open Library's limit. A timeout isn't retried: it
 * starts a cool-down renewed by a background probe, so an outage costs one shopper one
 * timeout. Callers cache what they derive, which is smaller than raw responses.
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

  /** Null for a 404. */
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
   * Probes in the background, never on a shopper's request.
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

/** Accepts seconds or an HTTP date. */
export function retryAfterMs(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1_000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
