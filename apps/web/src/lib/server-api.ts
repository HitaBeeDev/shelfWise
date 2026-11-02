import { type BookDetail, bookDetailSchema, buildPath, contract } from "@shelfwise/shared";
import { cacheLife, cacheTag } from "next/cache";

import { ApiError } from "@/lib/api-error";
import { API_BASE_URL } from "@/lib/env";

/**
 * Public catalog reads for Server Components (SEO pages). No auth, no cookies: an
 * access token lives in browser memory, so the server can't see it anyway. `/account`
 * and `/admin` data is fetched on the client with `api()` instead.
 *
 * Each read is a `"use cache"` function tagged for on-demand revalidation. Admin writes
 * call `POST /api/revalidate` with these tags (Phase 11), so a book page is rendered on
 * its first visit, cached, and refreshed only when it changes.
 */

export const cacheTags = {
  books: "books",
  book: (slug: string) => `book:${slug}`,
  work: (id: string) => `work:${id}`,
  author: (slug: string) => `author:${slug}`,
  genre: (slug: string) => `genre:${slug}`,
} as const;

async function getJson(path: string): Promise<unknown> {
  const res = await fetch(`${API_BASE_URL}${path}`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw await ApiError.fromResponse(res);
  return res.json();
}

/** One edition by slug, or null if it doesn't exist (the page calls `notFound()`). */
export async function getBook(slug: string): Promise<BookDetail | null> {
  "use cache";
  cacheTag(cacheTags.books, cacheTags.book(slug));
  cacheLife("days"); // a safety net only; tags do the real invalidation

  const json = await getJson(buildPath(contract["books.get"].path, { slug }));
  return json === null ? null : bookDetailSchema.parse(json);
}
