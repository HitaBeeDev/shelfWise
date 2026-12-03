import { Injectable, Logger } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";

/*
 * ★ One request budget for Open Library across every API instance and the worker.
 *
 * Open Library allows 3 requests/second from an identified client (a User-Agent with a
 * contact email) and 1/second otherwise (openlibrary.org/developers/api). Each request
 * books the next free slot in Redis with one atomic script, so two instances never use
 * the same slot, and waits until it. Redis's clock is the only clock, so instances with
 * skewed clocks still agree. A 429 from Open Library starts a cool-down every instance
 * honours (`coolDown`).
 *
 * Redis unreachable: each process keeps the same spacing on its own (one Render
 * instance in this deployment, so the limit still holds; with more, they'd each get it).
 */

/** Slot spacing: under 3/s identified (≈2.9/s), 1/s anonymous. */
export const IDENTIFIED_INTERVAL_MS = 350;
export const ANONYMOUS_INTERVAL_MS = 1_000;

/**
 * A shopper waits at most this long for a slot. Past it the request isn't made: the
 * caller shows what it has (the local catalog) instead of queueing a page load for
 * many seconds, which is also what keeps a traffic spike from becoming a request burst.
 */
export const MAX_WAIT_MS = 3_000;

const SLOT_KEY = "openlibrary:v1:next-slot";
const COOL_KEY = "openlibrary:v1:cool-down";

/**
 * KEYS[1] next free slot (ms), KEYS[2] cool-down (its TTL is what's left);
 * ARGV[1] interval ms, ARGV[2] max wait ms. Returns the wait in ms, or -1 when it's
 * longer than allowed (nothing is booked then).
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

/** Open Library is rate-limiting us, or the queue for a slot is too long. */
export class OpenLibraryBusyError extends Error {}

@Injectable()
export class OpenLibraryRateLimiter {
  private readonly log = new Logger("OpenLibraryRateLimiter");
  readonly intervalMs: number;
  /** The in-process fallback's next free slot and cool-down end (Date.now() ms). */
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

  /** Waits for this request's slot; throws OpenLibraryBusyError if that's too long. */
  async acquire(maxWaitMs = MAX_WAIT_MS): Promise<void> {
    const wait = (await this.bookShared(maxWaitMs)) ?? this.bookLocal(maxWaitMs);
    if (wait < 0) throw new OpenLibraryBusyError("Open Library request budget is used up");
    if (wait > 0) await sleep(wait);
  }

  /** Nobody asks Open Library for `ms` (after a 429 or a 503). */
  async coolDown(ms: number): Promise<void> {
    const until = Date.now() + ms;
    this.localCoolUntil = Math.max(this.localCoolUntil, until);
    if (!this.redis.isReady) return;
    await this.redis.set(COOL_KEY, "1", "PX", Math.max(1, Math.round(ms))).catch(() => undefined);
  }

  /** The wait from the shared budget, or null when Redis can't be used right now. */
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
