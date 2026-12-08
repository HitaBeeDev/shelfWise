import type { BookListQuery, CatalogShelf } from "@shelfwise/shared";

import type { DiscoveryQuery, LiveSort } from "../open-library/queries.js";

/*
 * A request goes to Open Library only when every filter and sort means the same thing
 * there (D11). Anything about the shop's own data (price, ratings, stock, bestselling) is
 * answered by the shop's books instead, never approximated.
 */

const LIVE_SORTS: Partial<Record<BookListQuery["sort"], LiveSort>> = {
  relevance: "popular",
  // "Oldest" isn't offered: Open Library's oldest records are dated 0 and 1000.
  newest: "newest",
  title: "title",
};

export const MAX_LIVE_LIMIT = 50;
/**
 * Open Library answers page 125 in ~1 s but page 400 in ~6 s, so deeper browsing means
 * narrowing the query instead.
 */
export const MAX_LIVE_PAGES = 125;
/**
 * Spares for what the rules drop, while staying within one Books API batch.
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
 * Null when the shop's own books must answer. `authorName` is the name behind the
 * `query.author` slug.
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
    // An explicit stock filter is about the shop's own stock, which only Postgres knows.
    query.inStock !== undefined;
  if (shopOnly || query.limit > MAX_LIVE_LIMIT || query.page > MAX_LIVE_PAGES) return null;
  if (query.author && !authorName) return null;

  const filters = {
    ...(query.language && { language: query.language }),
    ...(query.format && { format: query.format }),
    // First publication, so "after 2024" means new books, not new printings.
    ...(query.publishedAfter !== undefined && { firstPublishedFrom: query.publishedAfter }),
    ...(query.publishedBefore !== undefined && { firstPublishedTo: query.publishedBefore }),
  };
  const shelf = query.genre ? undefined : query.shelf;
  const lookup = Boolean(authorName || query.publisher);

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

export function shelfQuery(
  shelf: CatalogShelf,
  now = new Date(),
): Pick<DiscoveryQuery, "genre" | "firstPublishedFrom"> {
  switch (shelf) {
    case "new":
      return { firstPublishedFrom: now.getUTCFullYear() - 1 };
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
