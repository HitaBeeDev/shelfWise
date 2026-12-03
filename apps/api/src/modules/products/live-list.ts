import type { BookListQuery, CatalogShelf } from "@shelfwise/shared";

import type { DiscoveryQuery, LiveSort } from "../open-library/queries.js";

/*
 * ★ Which catalog requests Open Library answers (docs/DECISIONS.md D11). A request is
 * live only when every filter and the sort mean the same thing there; anything else
 * (price, page count, the shop's own ratings, awards, reading age, signed editions, tags,
 * stock, bestselling = the shop's own orders) is the shop's data and is answered by the
 * books the shop has, and the page says so (BookListResponse.catalog). Nothing is
 * approximated: a price filter never runs against Open Library results it could only
 * partly see.
 */

const LIVE_SORTS: Partial<Record<BookListQuery["sort"], LiveSort>> = {
  // "Relevance" without words: the most-read books among Open Library members.
  relevance: "popular",
  // By the work's first publication. ("Oldest" isn't offered: Open Library's oldest
  // records are dated 0 and 1000, data errors, checked 2026-12-03.)
  newest: "newest",
  title: "title",
};

/** Largest page Open Library serves us: two Books API batches at most. */
export const MAX_LIVE_LIMIT = 50;
/**
 * The deepest page offered: 125 pages of 24 = 3,000 works per listing. Open Library
 * answers page 125 in ~1 s but page 400 or 5,000 in ~6 s (2026-12-03); past this the
 * shopper narrows with a genre, a language, years or a search instead.
 */
export const MAX_LIVE_PAGES = 125;
/**
 * Discover asks each of its six shelves for this many, spares for the rules (a shelf's
 * exclusions, self-published, no print format): 48 candidates for a page of 24, still one
 * Books API batch (50).
 */
export const DISCOVER_PER_SHELF = 8;

export type LivePlan =
  | { kind: "single"; query: DiscoveryQuery }
  | {
      kind: "mix";
      base: Omit<DiscoveryQuery, "genre" | "subjects" | "page" | "limit">;
      page: number;
      perShelf: number;
    };

/**
 * What Open Library should be asked for a catalog request, or null when the shop's own
 * books must answer it. `authorName`: the name behind `query.author` (a shop author slug).
 */
export function livePlanFor(
  query: BookListQuery,
  authorName?: string | null,
  now = new Date(),
): LivePlan | null {
  const sort = LIVE_SORTS[query.sort];
  if (!sort) return null;
  const shopOnly =
    query.priceMinCents !== undefined ||
    query.priceMaxCents !== undefined ||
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
  if (shopOnly || query.limit > MAX_LIVE_LIMIT || query.page > MAX_LIVE_PAGES) return null;
  if (query.author && !authorName) return null;

  const filters = {
    ...(query.language && { language: query.language }),
    ...(query.format && { format: query.format }),
    // The catalog's year filter is "published"; for discovery that's the work's first
    // publication, so "after 2024" means new books, not new printings of old ones.
    ...(query.publishedAfter !== undefined && { firstPublishedFrom: query.publishedAfter }),
    ...(query.publishedBefore !== undefined && { firstPublishedTo: query.publishedBefore }),
  };
  const shelf = query.genre ? undefined : query.shelf;
  const lookup = Boolean(authorName || query.publisher);

  // Discover: "All books" as it opens (no genre, shelf, author or publisher, default sort).
  if (!query.genre && !shelf && !lookup && query.sort === "relevance") {
    return {
      kind: "mix",
      base: { ...filters, sort },
      page: query.page,
      perShelf: DISCOVER_PER_SHELF,
    };
  }
  return {
    kind: "single",
    query: {
      ...(query.genre && { genre: query.genre }),
      ...(shelf && shelfQuery(shelf, now)),
      ...(authorName && { author: authorName }),
      ...(query.publisher && { publisher: query.publisher }),
      ...filters,
      sort,
      page: query.page,
      limit: query.limit,
    },
  };
}

/** Each shelf is one real query: a genre or subjects, and a window of first publication. */
export function shelfQuery(
  shelf: CatalogShelf,
  now = new Date(),
): Pick<DiscoveryQuery, "genre" | "firstPublishedFrom"> {
  switch (shelf) {
    // First published last year or this year: new books, not new printings.
    case "new":
      return { firstPublishedFrom: now.getUTCFullYear() - 1 };
    // The most read since 2020 (the default window), any genre.
    case "popular":
      return {};
    case "modern-fiction":
      return { genre: "literary" };
    case "non-fiction":
      return { genre: "non-fiction" };
    case "classics":
      return { genre: "classics" };
  }
}
