import { Injectable } from "@nestjs/common";
import { isbnFromQuery, POPULAR_SEARCHES_MAX, type SearchPopularResponse } from "@shelfwise/shared";

import { ResponseCache } from "../../cache/response-cache.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 86_400_000;
/** Looks back this far: recent enough to follow what's in demand, long enough to have data. */
export const POPULAR_SEARCHES_DAYS = 30;
/**
 * A query is only shown once at least this many searches typed it. Logs carry no user,
 * so this can't count people, but it keeps one person's odd or personal one-off out of
 * everyone's search box.
 */
export const POPULAR_SEARCHES_MIN_COUNT = 3;
/** Longer ones read like a sentence someone typed, not a search others would reuse. */
export const POPULAR_SEARCH_MAX_LENGTH = 60;
/** Popularity moves slowly: ten minutes of staleness is fine and spares the GROUP BY. */
export const POPULAR_SEARCHES_TTL_SECONDS = 600;
const CACHE_KEY = "cache:v1:popular-searches";
/** Rows fetched before dropping ISBNs, so dropping them still leaves a full list. */
const OVERFETCH = 4;

/**
 * ★ `GET /search/popular`: the most typed queries in `search_logs` over the last 30 days,
 * for the empty search box (CHECKLIST 25.3). Grouped case- and space-insensitively like
 * the admin's search insights. Only searches that found books count, and an ISBN is a
 * lookup, not a suggestion: both are left out.
 */
@Injectable()
export class PopularSearchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: ResponseCache,
  ) {}

  popular(): Promise<SearchPopularResponse> {
    return this.cache.wrap(CACHE_KEY, { ttlSeconds: POPULAR_SEARCHES_TTL_SECONDS, tags: [] }, () =>
      this.load(),
    );
  }

  async load(now = new Date()): Promise<SearchPopularResponse> {
    const since = new Date(now.getTime() - POPULAR_SEARCHES_DAYS * DAY_MS);
    const rows = await this.prisma.$queryRaw<{ query: string }[]>`
      SELECT q AS query FROM (
        SELECT lower(btrim(regexp_replace(query, '\\s+', ' ', 'g'))) AS q
        FROM search_logs
        WHERE created_at >= ${since} AND created_at <= ${now} AND cardinality(result_ids) > 0
      ) normalized
      WHERE char_length(q) BETWEEN 2 AND ${POPULAR_SEARCH_MAX_LENGTH}
      GROUP BY q
      HAVING COUNT(*) >= ${POPULAR_SEARCHES_MIN_COUNT}
      ORDER BY COUNT(*) DESC, q
      LIMIT ${POPULAR_SEARCHES_MAX * OVERFETCH}
    `;
    return {
      queries: rows
        .map((row) => row.query)
        .filter((query) => isbnFromQuery(query) === null)
        .slice(0, POPULAR_SEARCHES_MAX),
    };
  }
}
