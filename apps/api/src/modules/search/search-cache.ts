import { createHash } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { cacheTags, contract, type SearchResponse } from "@shelfwise/shared";

import { schemaFingerprint, stableJson } from "../../cache/cache-key.js";
import { ResponseCache } from "../../cache/response-cache.js";
import type { QueryParse } from "./query-parse/parsed-query.js";

/** Stock and ratings move, but a minute of staleness is fine for results. */
export const SEARCH_CACHE_TTL_SECONDS = 60;
/** Includes the schema fingerprint, so a deploy that changes the shape starts fresh. */
const PREFIX = `search:v1:${schemaFingerprint(contract["search.query"].response)}:`;

export type CachedSearch = Omit<SearchResponse, "searchId">;

export { stableJson };

/**
 * Keyed by what the query means, not how it was typed: "Krimi unter 15 Euro" and
 * "krimi  unter 15€" share an entry. The caller puts the typed text back on a hit.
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
 * Every key is tagged `books`, so any book change drops all cached searches.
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
