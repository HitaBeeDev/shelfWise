import { type BookListQuery, cacheTags, contract } from "@shelfwise/shared";

import { hashedKey, schemaFingerprint } from "../../cache/response-cache.js";

/*
 * TTLs bound a read that raced a write, so pages showing stock keep them short.
 */
const V = "cache:v1:";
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
  tags: [cacheTags.genres],
} as const;

export const BOOK_LIST_TTL_SECONDS = 300;
/**
 * Short, so live discovery returns within seconds of Open Library recovering.
 */
export const BOOK_LIST_FALLBACK_TTL_SECONDS = 15;
export const BOOK_LIST_TAGS = [cacheTags.books] as const;

/**
 * One key per meaning, so `?page=1&sort=relevance` and `?inStock=true` share an entry with
 * `/books`.
 */
export function bookListCacheKey(query: BookListQuery): string {
  return hashedKey(`${V}books:${shape.list}:`, { ...query, inStock: query.inStock ?? true });
}

export const FACETS_TTL_SECONDS = 300;
export const facetsCacheKey = (genre?: string) => `${V}facets:${shape.facets}:${genre ?? ""}`;

export const SERIES_TTL_SECONDS = 300;
export const seriesCacheKey = (slug: string) => `${V}series:${shape.series}:${slug}`;

export const BOOK_DETAIL_TTL_SECONDS = 300;
export const bookDetailCacheKey = (slug: string) => `${V}book:${shape.detail}:${slug}`;
/**
 * Includes `books` because the page shows other editions' stock and the authors' names.
 */
export const bookDetailTags = (slug: string, workId: string) => [
  cacheTags.books,
  cacheTags.book(slug),
  cacheTags.work(workId),
];

export const SIMILAR_TTL_SECONDS = 600;
export const similarCacheKey = (slug: string) => `${V}similar:${shape.similar}:${slug}`;
export const similarTags = (slug: string) => [cacheTags.books, cacheTags.book(slug)];

/**
 * Keyed per Berlin day because a seasonal shelf starts or ends at midnight.
 */
export const COLLECTIONS_TTL_SECONDS = 300;
export const COLLECTION_TAGS = [cacheTags.collections, cacheTags.books] as const;
export const collectionsCacheKey = (day: string) => `${V}collections:${shape.collections}:${day}`;
export const collectionCacheKey = (slug: string, day: string) =>
  `${V}collection:${shape.collection}:${day}:${slug}`;

/**
 */
export const SITEMAP_CACHE = {
  key: `${V}sitemap:${shape.sitemap}`,
  ttlSeconds: 3600,
  tags: [cacheTags.books],
} as const;
