import { Injectable, Logger } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";

/*
 * One Open Library request budget across every instance. Each request books the next free
 * slot with one atomic Redis script, using Redis's clock so instances with skewed clocks
 * still agree. Without Redis each process spaces its own requests, which only holds the
 * limit while there's a single instance.
 */

/** Just under Open Library's 3/s for identified clients. */
export const IDENTIFIED_INTERVAL_MS = 350;
export const ANONYMOUS_INTERVAL_MS = 1_000;

/**
 * Past this the request isn't made and the caller shows the local catalog, which also
 * keeps a traffic spike from becoming a request burst.
 */
export const MAX_WAIT_MS = 3_000;

const SLOT_KEY = "openlibrary:v1:next-slot";
const COOL_KEY = "openlibrary:v1:cool-down";

/**
 * KEYS: next free slot (ms), cool-down. ARGV: interval ms, max wait ms. Returns the wait in
 * ms, or -1 (nothing booked) when it's too long.
 */
const ACQUIRE = `
local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
local slot = math.max(now, tonumber(redis.call('GET', KEYS[1]) or '0'))
local cool = redis.call('PTTL', KEYS[2])
if cool > 0 then slot = math.max(slot, now + cool) end
local wait = slot - now
if wait > tonumber(ARGV[2]) then return -1 end
redis.call('SET', KEYS[1], slot + tonumber(ARGV[1]), 'PX', 60000)
return wait
`;

export class OpenLibraryBusyError extends Error {}

@Injectable()
export class OpenLibraryRateLimiter {
  private readonly log = new Logger("OpenLibraryRateLimiter");
  readonly intervalMs: number;
  /** The in-process fallback's state. */
  private localNext = 0;
  private localCoolUntil = 0;

  constructor(
    private readonly redis: RedisService,
    config: AppConfig,
  ) {
    this.intervalMs = config.env.OPEN_LIBRARY_CONTACT_EMAIL
      ? IDENTIFIED_INTERVAL_MS
      : ANONYMOUS_INTERVAL_MS;
  }

  async acquire(maxWaitMs = MAX_WAIT_MS): Promise<void> {
    const wait = (await this.bookShared(maxWaitMs)) ?? this.bookLocal(maxWaitMs);
    if (wait < 0) throw new OpenLibraryBusyError("Open Library request budget is used up");
    if (wait > 0) await sleep(wait);
  }

  async coolDown(ms: number): Promise<void> {
    const until = Date.now() + ms;
    this.localCoolUntil = Math.max(this.localCoolUntil, until);
    if (!this.redis.isReady) return;
    await this.redis.set(COOL_KEY, "1", "PX", Math.max(1, Math.round(ms))).catch(() => undefined);
  }

  /** Null when Redis can't be used right now. */
  private async bookShared(maxWaitMs: number): Promise<number | null> {
    if (!this.redis.isReady) return null;
    try {
      const wait = await this.redis.eval(
        ACQUIRE,
        2,
        SLOT_KEY,
        COOL_KEY,
        this.intervalMs,
        maxWaitMs,
      );
      return Number(wait);
    } catch (error) {
      this.log.warn(`Shared budget unavailable, limiting this process only: ${String(error)}`);
      return null;
    }
  }

  private bookLocal(maxWaitMs: number): number {
    const now = Date.now();
    const slot = Math.max(now, this.localNext, this.localCoolUntil);
    const wait = slot - now;
    if (wait > maxWaitMs) return -1;
    this.localNext = slot + this.intervalMs;
    return wait;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
