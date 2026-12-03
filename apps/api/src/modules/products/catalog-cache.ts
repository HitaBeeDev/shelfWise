import { type BookListQuery, cacheTags, contract } from "@shelfwise/shared";

import { hashedKey, schemaFingerprint } from "../../cache/response-cache.js";

/*
 * ★ Cache-aside keys, TTLs and tags for the catalog's public reads (CHECKLIST 16). The
 * tags are what the writes already invalidate (CacheInvalidationService): admin book
 * edits clear `books`, `genres`, the book and its work; every sale, restock and review
 * clears `books` and the book. TTLs bound a read that raced a write; the pages showing
 * stock keep them short.
 */
const V = "cache:v1:";
/** Each route's response-schema fingerprint is part of its keys (see schemaFingerprint). */
const shape = {
  genres: schemaFingerprint(contract["genres.tree"].response),
  list: schemaFingerprint(contract["books.list"].response),
  facets: schemaFingerprint(contract["books.facets"].response),
  detail: schemaFingerprint(contract["books.get"].response),
  similar: schemaFingerprint(contract["books.similar"].response),
  series: schemaFingerprint(contract["series.get"].response),
  collections: schemaFingerprint(contract["collections.list"].response),
  collection: schemaFingerprint(contract["collections.get"].response),
  sitemap: schemaFingerprint(contract["sitemap.entries"].response),
};

export const GENRES_CACHE = {
  key: `${V}genres:${shape.genres}`,
  ttlSeconds: 600,
  /** Counts of active books per genre: change only with admin book writes. */
  tags: [cacheTags.genres],
} as const;

export const BOOK_LIST_TTL_SECONDS = 300;
/**
 * A page the shop's own books answered because Open Library was busy or down (D11): kept
 * briefly, so live discovery is back within seconds of Open Library answering again.
 */
export const BOOK_LIST_FALLBACK_TTL_SECONDS = 15;
/** Lists show stock and prices of many books: any book change drops them. */
export const BOOK_LIST_TAGS = [cacheTags.books] as const;

/**
 * One key per *meaning* of the list query: parsed (defaults applied, numbers coerced),
 * fields in any order, unset ones dropped, and `inStock` absent = true (the server's
 * default), so `?page=1&sort=relevance` and `?inStock=true` share an entry with `/books`.
 */
export function bookListCacheKey(query: BookListQuery): string {
  return hashedKey(`${V}books:${shape.list}:`, { ...query, inStock: query.inStock ?? true });
}

/** The sidebar's publisher and author lists: stock moves them, so any book change drops them. */
export const FACETS_TTL_SECONDS = 300;
export const facetsCacheKey = (genre?: string) => `${V}facets:${shape.facets}:${genre ?? ""}`;

/** A series page (CHECKLIST 25.5): stock and prices on it, dropped with the book lists. */
export const SERIES_TTL_SECONDS = 300;
export const seriesCacheKey = (slug: string) => `${V}series:${shape.series}:${slug}`;

export const BOOK_DETAIL_TTL_SECONDS = 300;
export const bookDetailCacheKey = (slug: string) => `${V}book:${shape.detail}:${slug}`;
/**
 * The page shows the book, its work's other editions (their stock and prices) and its
 * authors' names (an author rename clears `books`): so `books` too, not just its own tags.
 */
export const bookDetailTags = (slug: string, workId: string) => [
  cacheTags.books,
  cacheTags.book(slug),
  cacheTags.work(workId),
];

export const SIMILAR_TTL_SECONDS = 600;
export const similarCacheKey = (slug: string) => `${V}similar:${shape.similar}:${slug}`;
/** Ranked from other books' tags, genres, ratings and stock: any book change drops it. */
export const similarTags = (slug: string) => [cacheTags.books, cacheTags.book(slug)];

/**
 * Curated collections (CHECKLIST 25.2): per Berlin day (a seasonal shelf starts or ends at
 * midnight), and they show books' stock and prices, so book changes drop them too.
 */
export const COLLECTIONS_TTL_SECONDS = 300;
export const COLLECTION_TAGS = [cacheTags.collections, cacheTags.books] as const;
export const collectionsCacheKey = (day: string) => `${V}collections:${shape.collections}:${day}`;
export const collectionCacheKey = (slug: string, day: string) =>
  `${V}collection:${shape.collection}:${day}:${slug}`;

/**
 * The sitemap's slugs: any admin book write (add, deactivate, rename, re-credit) clears
 * `books`. Search engines read it a few times a day, so an hour bounds the rest.
 */
export const SITEMAP_CACHE = {
  key: `${V}sitemap:${shape.sitemap}`,
  ttlSeconds: 3600,
  tags: [cacheTags.books],
} as const;
