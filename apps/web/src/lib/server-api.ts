import {
  type AuthorDetail,
  type BookDetail,
  type BookListQueryInput,
  type BookListResponse,
  buildPath,
  contract,
  type EndpointName,
  type GenreTree,
  type SearchQueryInput,
  type SearchResponse,
  type SimilarBooksResponse,
} from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { buildUrl } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

/**
 * Public catalog reads for Server Components (SEO pages). No auth and no cookies: the
 * access token lives in browser memory, so `/account` and `/admin` fetch on the client.
 *
 * ★ Every read first awaits `connection()`, so it runs at request time and never during
 * `next build`: builds don't depend on the API being up (a sleeping Render instance can't
 * fail a Vercel deploy). The inner `"use cache"` function still caches the result, tagged
 * for on-demand revalidation by admin edits (`POST /api/revalidate`, Phase 11).
 * Pages that call these must render them inside `<Suspense>`.
 */

export const cacheTags = {
  books: "books",
  genres: "genres",
  book: (slug: string) => `book:${slug}`,
  work: (id: string) => `work:${id}`,
  author: (slug: string) => `author:${slug}`,
  genre: (slug: string) => `genre:${slug}`,
} as const;

/** GET an endpoint by contract name and parse it. `null` on 404. */
async function serverGet<T>(
  name: EndpointName,
  params: Record<string, string> = {},
  query: Record<string, string | number | boolean | undefined> = {},
): Promise<T | null> {
  const def = contract[name];
  const res = await fetch(buildUrl(buildPath(def.path, params), query), {
    headers: { Accept: "application/json" },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw await ApiError.fromResponse(res);
  const schema = def.response;
  if (typeof schema !== "object" || schema === null) return null;
  return schema.parse(await res.json()) as T;
}

async function cachedGenreTree(): Promise<GenreTree> {
  "use cache";
  cacheTag(cacheTags.genres);
  cacheLife("hours");
  return (await serverGet<GenreTree>("genres.tree")) ?? [];
}

async function cachedBooks(query: BookListQueryInput): Promise<BookListResponse> {
  "use cache";
  cacheTag(cacheTags.books, ...(query.genre ? [cacheTags.genre(query.genre)] : []));
  cacheLife("hours");
  // The input type of coerced query fields is `unknown`; at runtime they're plain values.
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<BookListResponse>("books.list", {}, params);
  if (!result) throw new Error("Book list returned 404");
  return result;
}

async function cachedBook(slug: string): Promise<BookDetail | null> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.book(slug));
  cacheLife("days"); // a safety net only; tags do the real invalidation
  return serverGet<BookDetail>("books.get", { slug });
}

async function cachedAuthor(slug: string): Promise<AuthorDetail | null> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.author(slug));
  cacheLife("days");
  return serverGet<AuthorDetail>("authors.get", { slug });
}

export async function getGenreTree() {
  await connection();
  return cachedGenreTree();
}

export async function getBooks(query: BookListQueryInput) {
  await connection();
  return cachedBooks(query);
}

/** One edition by slug, or null (the page calls `notFound()`). */
export async function getBook(slug: string) {
  await connection();
  return cachedBook(slug);
}

async function cachedSimilar(slug: string): Promise<SimilarBooksResponse> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.book(slug));
  cacheLife("days");
  return (await serverGet<SimilarBooksResponse>("books.similar", { slug })) ?? { items: [] };
}

/** ★ "Books like this": nearest by embedding, other editions of the work excluded (API). */
export async function getSimilarBooks(slug: string) {
  await connection();
  return cachedSimilar(slug);
}

export async function getAuthor(slug: string) {
  await connection();
  return cachedAuthor(slug);
}

/**
 * ★ Smart search. Not cached here: every search gets its own `searchId` for click
 * tracking, and the API caches results in Redis (Phase 12).
 */
export async function getSearchResults(query: SearchQueryInput): Promise<SearchResponse> {
  await connection();
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<SearchResponse>("search.query", {}, params);
  if (!result) throw new Error("Search returned 404");
  return result;
}
