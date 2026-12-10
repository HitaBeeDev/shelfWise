import { Injectable } from "@nestjs/common";
import type { IsbnLookupResponse } from "@shelfwise/shared";

import { RedisService } from "../../../redis/redis.service.js";

/** Short because Redis runs `noeviction`. */
const FOUND_TTL_SECONDS = 3_600;
const MISSING_TTL_SECONDS = 600;
const cacheKey = (isbn: string) => `isbn-lookup:v1:${isbn}`;

/** Lookups and known misses in Redis; Redis down means asking Open Library again. */
@Injectable()
export class IsbnLookupCache {
  constructor(private readonly redis: RedisService) {}

  /** Null is a known miss; undefined means not cached. */
  async get(isbn: string): Promise<IsbnLookupResponse | null | undefined> {
    if (!this.redis.isReady) return undefined;
    try {
      const value = await this.redis.get(cacheKey(isbn));
      return value === null ? undefined : (JSON.parse(value) as IsbnLookupResponse | null);
    } catch {
      return undefined; // fall back to asking Open Library
    }
  }

  async set(isbn: string, result: IsbnLookupResponse | null): Promise<void> {
    if (!this.redis.isReady) return;
    const ttl = result ? FOUND_TTL_SECONDS : MISSING_TTL_SECONDS;
    await this.redis.set(cacheKey(isbn), JSON.stringify(result), "EX", ttl).catch(() => undefined);
  }
}
