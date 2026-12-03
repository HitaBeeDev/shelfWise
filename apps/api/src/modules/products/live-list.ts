import type { BookListQuery } from "@shelfwise/shared";

import type { DiscoveryQuery, LiveSort } from "../open-library/queries.js";

/*
 * ★ Which catalog requests Open Library answers (docs/DECISIONS.md D11). A request is
 * live only when every filter and the sort mean the same thing there; anything else
 * (price, format, page count, the shop's own ratings, awards, reading age, signed
 * editions, tags, bestselling = the shop's own orders) is the shop's data and stays on
 * Postgres. Nothing is approximated: a price filter never runs against Open Library
 * results it could only partly see.
 */

const LIVE_SORTS: Partial<Record<BookListQuery["sort"], LiveSort>> = {
  // "Relevance" without words: the most-read books among Open Library members.
  relevance: "popular",
  newest: "newest",
  title: "title",
};

/** Largest page Open Library serves us: two Books API batches at most. */
export const MAX_LIVE_LIMIT = 50;

/**
 * The discovery query for a catalog request, or null when Postgres must answer it.
 * `authorName`: the name behind `query.author` (a shop author slug), when there is one.
 */
export function liveQueryFor(
  query: BookListQuery,
  authorName?: string | null,
): DiscoveryQuery | null {
  const sort = LIVE_SORTS[query.sort];
  if (!sort) return null;
  const shopOnly =
    query.priceMinCents !== undefined ||
    query.priceMaxCents !== undefined ||
    query.format !== undefined ||
    query.pagesMin !== undefined ||
    query.pagesMax !== undefined ||
    query.tag !== undefined ||
    query.ratingMin !== undefined ||
    query.awardWinner === true ||
    query.age !== undefined ||
    query.edition !== undefined ||
    // An explicit stock filter asks about the shop's own stock ("{count} books in stock"
    // on the homepage, "show sold-out books too"): Postgres knows all of it. Browsing
    // leaves it unset.
    query.inStock !== undefined;
  if (shopOnly || query.limit > MAX_LIVE_LIMIT) return null;
  if (query.author && !authorName) return null;
  return {
    ...(query.genre && { genre: query.genre }),
    ...(authorName && { author: authorName }),
    ...(query.publisher && { publisher: query.publisher }),
    ...(query.language && { language: query.language }),
    // The catalog's year filter is "published"; for discovery that's the work's first
    // publication, so "after 2024" means new books, not new printings of old ones.
    ...(query.publishedAfter !== undefined && { firstPublishedFrom: query.publishedAfter }),
    ...(query.publishedBefore !== undefined && { firstPublishedTo: query.publishedBefore }),
    sort,
    page: query.page,
    limit: query.limit,
  };
}
