import { createHash } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";
import { cacheTags, type SearchResponse } from "@shelfwise/shared";

import { redisTagKey } from "../../cache/cache-invalidation.service.js";
import { describeError, RedisService } from "../../redis/redis.service.js";
import type { QueryParse } from "./parse-query.js";

/** Short: stock and ratings move; a minute of staleness is fine for search results. */
export const SEARCH_CACHE_TTL_SECONDS = 60;
const PREFIX = "search:v1:";

/** The cached part of a response: everything except the per-request `searchId`. */
export type CachedSearch = Omit<SearchResponse, "searchId">;

/** Key-sorted JSON, so equal objects always serialize the same way. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * The key comes from what the query *means* (the parse, after removed chips), not how it
 * was typed: "Krimi unter 15 Euro" and "krimi  bis 15€" share an entry. The typed text
 * isn't part of it; the caller puts the current request's `query` back on a hit.
 */
export function searchCacheKey(
  parse: Pick<QueryParse, "hard" | "soft" | "authorText" | "likeText" | "semanticText">,
  paging: { page: number; limit: number },
): string {
  const meaning = stableJson({
    hard: parse.hard,
    soft: parse.soft,
    author: parse.authorText?.toLowerCase(),
    like: parse.likeText?.toLowerCase(),
    text: parse.semanticText,
    page: paging.page,
    limit: paging.limit,
  });
  return PREFIX + createHash("sha256").update(meaning).digest("hex");
}

/**
 * Redis cache for search responses (CHECKLIST 12.3). Every key is registered under the
 * `books` cache tag, so CacheInvalidationService drops all cached searches when a book
 * changes. A Redis error never fails a search: it is logged and the search runs uncached.
 */
@Injectable()
export class SearchCache {
  private readonly log = new Logger("SearchCache");

  constructor(private readonly redis: RedisService) {}

  async get(key: string): Promise<CachedSearch | null> {
    try {
      const raw = await this.redis.get(key);
      return raw ? (JSON.parse(raw) as CachedSearch) : null;
    } catch (error) {
      this.log.warn(`Read failed, searching uncached: ${describeError(error as Error)}`);
      return null;
    }
  }

  async set(key: string, value: CachedSearch): Promise<void> {
    const tag = redisTagKey(cacheTags.books);
    try {
      await this.redis
        .multi()
        .set(key, JSON.stringify(value), "EX", SEARCH_CACHE_TTL_SECONDS)
        .sadd(tag, key)
        // Keeps the tag set from living forever; members whose keys expired are harmless.
        .expire(tag, SEARCH_CACHE_TTL_SECONDS * 10)
        .exec();
    } catch (error) {
      this.log.warn(`Write failed: ${describeError(error as Error)}`);
    }
  }
}
