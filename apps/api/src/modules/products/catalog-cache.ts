import { type BookListQuery, cacheTags } from "@shelfwise/shared";

import { hashedKey } from "../../cache/response-cache.js";

/*
 * ★ Cache-aside keys, TTLs and tags for the catalog's public reads (CHECKLIST 16). The
 * tags are what the writes already invalidate (CacheInvalidationService): admin book
 * edits clear `books`, `genres`, the book and its work; every sale, restock and review
 * clears `books` and the book. TTLs bound a read that raced a write; the pages showing
 * stock keep them short.
 */
const V = "cache:v1:";

export const GENRES_CACHE = {
  key: `${V}genres`,
  ttlSeconds: 600,
  /** Counts of active books per genre: change only with admin book writes. */
  tags: [cacheTags.genres],
} as const;

export const BOOK_LIST_TTL_SECONDS = 300;
/** Lists show stock and prices of many books: any book change drops them. */
export const BOOK_LIST_TAGS = [cacheTags.books] as const;

/**
 * One key per *meaning* of the list query: parsed (defaults applied, numbers coerced),
 * fields in any order, unset ones dropped, and `inStock` absent = true (the server's
 * default), so `?page=1&sort=relevance` and `?inStock=true` share an entry with `/books`.
 */
export function bookListCacheKey(query: BookListQuery): string {
  return hashedKey(`${V}books:`, { ...query, inStock: query.inStock ?? true });
}

export const BOOK_DETAIL_TTL_SECONDS = 300;
export const bookDetailCacheKey = (slug: string) => `${V}book:${slug}`;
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
export const similarCacheKey = (slug: string) => `${V}similar:${slug}`;
/** Ranked from other books' tags, genres, ratings and stock: any book change drops it. */
export const similarTags = (slug: string) => [cacheTags.books, cacheTags.book(slug)];
