import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { fetchOnce, openLibraryUserAgent } from "./client/fetch-once.js";
import { RecoveryProbe } from "./client/recovery-probe.js";
import { OpenLibraryBusyError, OpenLibraryUnavailableError } from "./open-library-errors.js";
import { OpenLibraryRateLimiter } from "./rate-limit.js";

const ATTEMPTS = 3;
const BACKOFF_MS = 500;
/** Longer Retry-After values cool down every instance and fail the request. */
const MAX_RETRY_AFTER_MS = 2_000;

/**
 * The only path to Open Library (docs/DATA_SOURCES.md). Rate-limited across instances so
 * the whole deployment stays under Open Library's limit. A timeout isn't retried: it
 * starts a cool-down renewed by a background probe, so an outage costs one shopper one
 * timeout. Callers cache what they derive, which is smaller than raw responses.
 */
@Injectable()
export class OpenLibraryClient implements OnModuleDestroy {
  private readonly log = new Logger("OpenLibrary");
  private readonly userAgent: string;
  private readonly probe: RecoveryProbe;
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    config: AppConfig,
    private readonly limiter: OpenLibraryRateLimiter,
  ) {
    this.userAgent = openLibraryUserAgent(config.env.OPEN_LIBRARY_CONTACT_EMAIL);
    this.probe = new RecoveryProbe(limiter, this.userAgent);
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
      const result = await fetchOnce(path, this.userAgent);
      if (result.kind === "ok") return result.body;
      lastError = result.message;
      if (result.kind === "fatal" || attempt === ATTEMPTS) break;
      if (result.retryAfterMs !== undefined) {
        await this.limiter.coolDown(result.retryAfterMs);
        if (result.timedOut) this.probe.start();
        if (result.retryAfterMs > MAX_RETRY_AFTER_MS) break;
        continue; // acquire() waits out the cool-down
      }
      await sleep(BACKOFF_MS * 2 ** (attempt - 1) * (0.75 + Math.random() / 2));
    }
    this.log.warn(`${path.split("?")[0]}: ${lastError}`);
    throw new OpenLibraryUnavailableError(lastError);
  }

  onModuleDestroy(): void {
    this.probe.stop();
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
