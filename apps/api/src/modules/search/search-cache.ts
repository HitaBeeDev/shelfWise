import { createHash } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { cacheTags, contract, type SearchResponse } from "@shelfwise/shared";

import { ResponseCache, schemaFingerprint, stableJson } from "../../cache/response-cache.js";
import type { QueryParse } from "./parse-query.js";

/** Short: stock and ratings move; a minute of staleness is fine for search results. */
export const SEARCH_CACHE_TTL_SECONDS = 60;
/** With the response schema's fingerprint: a deploy that changes the shape starts fresh. */
const PREFIX = `search:v1:${schemaFingerprint(contract["search.query"].response)}:`;

/** The cached part of a response: everything except the per-request `searchId`. */
export type CachedSearch = Omit<SearchResponse, "searchId">;

export { stableJson };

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
 * Redis cache for search responses (CHECKLIST 12.3), through ResponseCache (CHECKLIST
 * 16): every key is registered under the `books` cache tag, so CacheInvalidationService
 * drops all cached searches when a book changes. A Redis error never fails a search: it
 * is logged and the search runs uncached.
 */
@Injectable()
export class SearchCache {
  constructor(private readonly cache: ResponseCache) {}

  get(key: string): Promise<CachedSearch | null> {
    return this.cache.get<CachedSearch>(key);
  }

  set(key: string, value: CachedSearch): Promise<void> {
    return this.cache.set(key, value, {
      ttlSeconds: SEARCH_CACHE_TTL_SECONDS,
      tags: [cacheTags.books],
    });
  }
}
