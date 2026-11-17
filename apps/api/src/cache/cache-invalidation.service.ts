import { Injectable, Logger } from "@nestjs/common";
import { REVALIDATE_PATH } from "@shelfwise/shared";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "../redis/redis.service.js";

/** Redis set of the cache keys tagged `tag`; Phase 16's cache-aside adds keys to it. */
export const redisTagKey = (tag: string) => `cache:tag:${tag}`;

const WEB_TIMEOUT_MS = 5_000;

/**
 * Drops stale data from both caches after a write (CHECKLIST 11):
 *
 * 1. Redis: every key listed in `cache:tag:{tag}`, then the set itself. Whoever caches a
 *    response in Redis must `SADD cache:tag:{tag} <key>` for each of its tags.
 * 2. Next.js: `POST {WEB_ORIGIN}/api/revalidate` with the tags, so pages render fresh on
 *    the next request (apps/web/src/app/api/revalidate/route.ts).
 *
 * Never throws: the write already committed, and a cache that can't be reached is not a
 * reason to tell the admin it failed. Failures are logged; `cacheLife` bounds how long a
 * page can stay stale.
 */
@Injectable()
export class CacheInvalidationService {
  private readonly log = new Logger("CacheInvalidation");
  private readonly revalidateUrl: string;
  private readonly secret: string | undefined;

  constructor(
    private readonly redis: RedisService,
    config: AppConfig,
  ) {
    this.revalidateUrl = new URL(REVALIDATE_PATH, config.env.WEB_ORIGIN[0]).toString();
    this.secret = config.env.REVALIDATE_SECRET;
    // Said once, not per edit: without it the website keeps serving edited books from its
    // cache (production refuses to start without it; `pnpm dev` sets one locally).
    if (!this.secret && config.env.NODE_ENV !== "test") {
      this.log.warn(
        "REVALIDATE_SECRET unset: admin edits won't refresh the website's cached pages",
      );
    }
  }

  async invalidate(tags: Iterable<string>): Promise<void> {
    const unique = [...new Set(tags)];
    if (unique.length === 0) return;
    await Promise.all([this.clearRedis(unique), this.revalidateWeb(unique)]);
  }

  private async clearRedis(tags: string[]): Promise<void> {
    if (!this.redis.isReady) {
      // Entries for these tags may be served stale once Redis is back: their TTL
      // (≤ 10 min for the catalog, 1 h at most) bounds it.
      this.log.warn(`Redis unavailable, keys not cleared for ${tags.join(", ")}`);
      return;
    }
    try {
      const setKeys = tags.map(redisTagKey);
      const members = await this.redis.sunion(...setKeys);
      await this.redis.del(...members, ...setKeys);
    } catch (error) {
      this.log.warn(
        `Redis keys not cleared for ${tags.join(", ")}: ${describeError(error as Error)}`,
      );
    }
  }

  private async revalidateWeb(tags: string[]): Promise<void> {
    if (!this.secret) return; // local dev without the web app's secret
    try {
      const res = await fetch(this.revalidateUrl, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${this.secret}` },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(WEB_TIMEOUT_MS),
      });
      if (!res.ok) this.log.warn(`Web revalidation answered ${res.status} for ${tags.join(", ")}`);
    } catch (error) {
      this.log.warn(
        `Web revalidation failed for ${tags.join(", ")}: ${describeError(error as Error)}`,
      );
    }
  }
}
