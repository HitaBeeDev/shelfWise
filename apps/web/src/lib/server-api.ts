import {
  type AuthorDetail,
  type BookDetail,
  type BookListQueryInput,
  type BookListResponse,
  buildPath,
  cacheTags,
  type CatalogFacets,
  type Collection,
  type CollectionList,
  contract,
  type EndpointName,
  type GenreTree,
  type SearchQueryInput,
  type SearchResponse,
  type SeriesDetail,
  type SharedWishlist,
  type SimilarBooksResponse,
  type Sitemap,
} from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";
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
 * for on-demand revalidation by admin edits (`POST /api/revalidate`, src/app/api/revalidate).
 * Pages that call these must render them inside `<Suspense>`.
 */

export { cacheTags };

/**
 * ★ Rate limits (API CHECKLIST 16): every server-side read comes from a few Vercel IPs,
 * so it sends INTERNAL_API_SECRET (server-only, same value as the API's). Cached reads
 * then skip the limits; the uncached search also names the visitor (`clientIp`), who is
 * limited as if calling the API directly.
 */
function apiHeaders(clientIp?: string | null): HeadersInit {
  const secret = process.env.INTERNAL_API_SECRET;
  return {
    Accept: "application/json",
    ...(secret ? { "x-internal-secret": secret } : {}),
    ...(secret && clientIp ? { "x-client-ip": clientIp } : {}),
  };
}

/** The visitor's IP as Vercel reports it (it overwrites both headers, so not spoofable). */
async function visitorIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

/** GET an endpoint by contract name and parse it. `null` on 404. */
async function serverGet<T>(
  name: EndpointName,
  params: Record<string, string> = {},
  query: Record<string, string | number | boolean | undefined> = {},
  clientIp?: string | null,
): Promise<T | null> {
  const def = contract[name];
  const res = await fetch(buildUrl(buildPath(def.path, params), query), {
    headers: apiHeaders(clientIp),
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

async function cachedFacets(genre?: string): Promise<CatalogFacets> {
  "use cache";
  cacheTag(cacheTags.books, ...(genre ? [cacheTags.genre(genre)] : []));
  cacheLife("hours");
  const result = await serverGet<CatalogFacets>("books.facets", {}, { genre });
  if (!result) throw new Error("Catalog facets returned 404");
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

async function cachedSeries(slug: string): Promise<SeriesDetail | null> {
  "use cache";
  // Stock and prices are on it: any book change drops it (admin edits tag `books`).
  cacheTag(cacheTags.books);
  cacheLife("hours");
  return serverGet<SeriesDetail>("series.get", { slug });
}

async function cachedSitemap(): Promise<Sitemap> {
  "use cache";
  // Admin book writes (add, deactivate, rename, re-credit) tag `books`.
  cacheTag(cacheTags.books);
  cacheLife("hours");
  const result = await serverGet<Sitemap>("sitemap.entries");
  if (!result) throw new Error("Sitemap returned 404");
  return result;
}

async function cachedCollections(): Promise<CollectionList> {
  "use cache";
  // Book changes (stock, price, withdrawn) show on the shelves too.
  cacheTag(cacheTags.collections, cacheTags.books);
  // Short: a seasonal shelf starts or ends at Berlin midnight, with no write to revalidate.
  cacheLife("minutes");
  return (await serverGet<CollectionList>("collections.list")) ?? { items: [] };
}

async function cachedCollection(slug: string): Promise<Collection | null> {
  "use cache";
  cacheTag(cacheTags.collections, cacheTags.books);
  cacheLife("minutes");
  return serverGet<Collection>("collections.get", { slug });
}

/** The curated shelves showing today (CHECKLIST 25.2). */
export async function getCollections() {
  await connection();
  return cachedCollections();
}

/** One curated collection, or null when it isn't showing (the page calls `notFound()`). */
export async function getCollection(slug: string) {
  await connection();
  return cachedCollection(slug);
}

/** Slugs of the active books and of the authors and series with one (app/sitemap.ts). */
export async function getSitemap() {
  await connection();
  return cachedSitemap();
}

export async function getGenreTree() {
  await connection();
  return cachedGenreTree();
}

export async function getBooks(query: BookListQueryInput) {
  await connection();
  return cachedBooks(query);
}

/** The sidebar's author and publisher lists for a genre (or all books). */
export async function getCatalogFacets(genre?: string) {
  await connection();
  return cachedFacets(genre);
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

/** A series page's data, or null (the page calls `notFound()`). */
export async function getSeries(slug: string) {
  await connection();
  return cachedSeries(slug);
}

/**
 * A wishlist shared by link (CHECKLIST 25.6), or null. Not cached: turning sharing off
 * must stop the link at once, and the list shows live stock.
 */
export async function getSharedWishlist(token: string) {
  await connection();
  return serverGet<SharedWishlist>("wishlists.shared", { token });
}

/**
 * ★ Smart search. Not cached here: every search gets its own `searchId` for click
 * tracking, and the API caches results in Redis (Phase 12).
 */
export async function getSearchResults(query: SearchQueryInput): Promise<SearchResponse> {
  await connection();
  const params = query as Record<string, string | number | boolean | undefined>;
  const result = await serverGet<SearchResponse>("search.query", {}, params, await visitorIp());
  if (!result) throw new Error("Search returned 404");
  return result;
}

/** Enough results for the hero's cover composition (five with covers) and the counts. */
const SHOWCASE_LIMIT = 8;

async function cachedSearchShowcase(q: string): Promise<SearchResponse> {
  "use cache";
  cacheTag(cacheTags.books);
  cacheLife("hours");
  const result = await serverGet<SearchResponse>("search.query", {}, { q, limit: SHOWCASE_LIMIT });
  if (!result) throw new Error("Search returned 404");
  return result;
}

/**
 * The home page's example searches (hero covers, smart discovery): a real search for a fixed query,
 * cached for hours. Unlike `getSearchResults` it shares one answer between visitors, so
 * it adds one search log row per cache refresh, not one per page view.
 */
export async function getSearchShowcase(q: string) {
  await connection();
  return cachedSearchShowcase(q);
}
