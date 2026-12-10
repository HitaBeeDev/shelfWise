import type { BookFormat, Language } from "@shelfwise/shared";

import { isLookup, queryClauses } from "./search-query/query-clauses.js";
import { SEARCH_FIELDS, SORT_PARAM } from "./search-query/search-vocabulary.js";

/*
 * Open Library Search API queries, pure so the exact strings are tested. Checked against
 * the live API on 2026-12-03 (docs/DATA_SOURCES.md "Live catalog"):
 *
 * - `language:` in `q` filters works; `lang=` picks which edition comes back, so the German
 *   Fourth Wing returns with its German ISBN and cover.
 * - `first_publish_year` is the work's first edition, so a 2025 reprint of Jane Eyre isn't
 *   a recent book.
 * - `sort=readinglog` is stable between requests; `trending` changes hourly and would make
 *   page 2 repeat page 1.
 */

export type LiveSort = "popular" | "newest" | "title";

export interface DiscoveryQuery {
  text?: string;
  title?: string;
  author?: string;
  isbn?: string;
  publisher?: string;
  genre?: string;
  subjects?: readonly string[];
  excludeSubjects?: readonly string[];
  language?: Language;
  format?: BookFormat;
  firstPublishedFrom?: number;
  firstPublishedTo?: number;
  sort: LiveSort;
  page: number;
  limit: number;
}

/**
 * Always limited to English or German editions. `now` caps the recency window so
 * future-dated records are excluded.
 */
export function searchParams(query: DiscoveryQuery, now = new Date()): URLSearchParams {
  const params = new URLSearchParams({
    q: queryClauses(query, now)
      .join(" AND ")
      .replace(/ AND -/g, " -"),
    fields: SEARCH_FIELDS,
    sort: SORT_PARAM[query.sort],
    page: String(query.page),
    limit: String(query.limit),
  });
  if (query.title) params.set("title", query.title);
  if (query.author) params.set("author", query.author);
  // A preference, not a filter. English first when both are allowed, so a work with
  // English and Italian editions isn't returned (and then dropped) as the Italian one.
  params.set("lang", query.language ?? "en");
  if (isLookup(query) && query.sort === "popular" && (query.text || query.title))
    params.delete("sort");
  return params;
}
