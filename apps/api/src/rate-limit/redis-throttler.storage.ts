import { Injectable, Logger } from "@nestjs/common";
import type { ThrottlerStorage } from "@nestjs/throttler";

import { describeError, RedisService } from "../redis/redis.service.js";

/** The throttler hashes its keys, so no IP is stored in Redis. */
export const throttleKey = (key: string) => `throttle:${key}`;
const blockKey = (key: string) => `throttle:${key}:blocked`;

/**
 * Fixed window, one round trip. KEYS: counter, block marker. ARGV: window ms, limit, block
 * ms. Returns {hits, window ms left, blocked 0/1, block ms left}.
 */
const INCREMENT_SCRIPT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
local blocked = redis.call('PTTL', KEYS[2])
if blocked > 0 then return {hits, ttl, 1, blocked} end
if hits > tonumber(ARGV[2]) then
  redis.call('SET', KEYS[2], '1', 'PX', ARGV[3])
  return {hits, ttl, 1, tonumber(ARGV[3])}
end
return {hits, ttl, 0, 0}
`;

/**
 * Shared by every API instance and survives restarts, unlike the in-memory default. With
 * Redis down requests go through at once: refusing everything would itself be the outage.
 */
@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly log = new Logger("RateLimit");
  private failing = false;

  constructor(private readonly redis: RedisService) {}

  async increment(key: string, ttl: number, limit: number, blockDuration: number) {
    if (!this.redis.isReady) return this.letThrough("not connected");
    try {
      const [totalHits, ttlMs, blocked, blockMs] = (await this.redis.eval(
        INCREMENT_SCRIPT,
        2,
        throttleKey(key),
        blockKey(key),
        String(ttl),
        String(limit),
        String(blockDuration),
      )) as [number, number, number, number];
      this.failing = false;
      // Seconds, for Retry-After / X-RateLimit-Reset.
      return {
        totalHits,
        timeToExpire: Math.ceil(Math.max(ttlMs, 0) / 1_000),
        isBlocked: blocked === 1,
        timeToBlockExpire: Math.ceil(blockMs / 1_000),
      };
    } catch (error) {
      return this.letThrough(describeError(error as Error));
    }
  }

  private letThrough(reason: string) {
    if (!this.failing) {
      this.failing = true;
      this.log.warn(`Redis unavailable, not rate limiting: ${reason}`);
    }
    return { totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 };
  }
}
