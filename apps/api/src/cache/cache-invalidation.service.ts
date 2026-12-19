import { Injectable, Logger } from "@nestjs/common";
import { REVALIDATE_PATH } from "@shelfwise/shared";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "../redis/redis.service.js";

/** ResponseCache adds every key it stores to the sets of its tags. */
export const redisTagKey = (tag: string) => `cache:tag:${tag}`;

const WEB_TIMEOUT_MS = 5_000;

/**
 * Clears tagged Redis keys and asks Next.js to revalidate the same tags. Never throws: the
 * write already committed, so an unreachable cache is logged, not reported as a failure.
 * TTLs and `cacheLife` bound how long anything stays stale.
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
    // Warn once: without the secret, edited books stay stale on the website.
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
      // These entries may be served stale once Redis is back, until their TTL runs out.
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

  private async revalidateWeb(all: string[]): Promise<void> {
    if (!this.secret) return; // local dev without the web app's secret
    // No page is tagged with a work, and every live book's first view clears one: a
    // request to the website each time, for nothing.
    const tags = all.filter((tag) => !tag.startsWith("work:"));
    if (tags.length === 0) return;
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
