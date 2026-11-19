import { z } from "zod";

/**
 * Cache tags shared by the web app's `"use cache"` reads (apps/web/src/lib/server-api.ts)
 * and the API, which sends them after admin writes so both caches drop the stale data:
 * Redis keys (Phase 16) and the Next.js pages, through `POST /api/revalidate` on the web.
 */
export const cacheTags = {
  books: "books",
  genres: "genres",
  /** Curated collections (any of them: the homepage shows them together). */
  collections: "collections",
  book: (slug: string) => `book:${slug}`,
  work: (id: string) => `work:${id}`,
  author: (slug: string) => `author:${slug}`,
  genre: (slug: string) => `genre:${slug}`,
} as const;

/** One of the tags above; anything else is refused, so the route can't be used to probe. */
export const cacheTagSchema = z
  .string()
  .regex(
    /^(?:books|genres|collections|(?:book|author|genre):[a-z0-9]+(?:-[a-z0-9]+)*|work:[A-Za-z0-9_-]+)$/,
    "Unknown cache tag",
  );

/** Path of the web app's revalidation route (Next.js route handler). */
export const REVALIDATE_PATH = "/api/revalidate";

/** `POST /api/revalidate` body; the request carries `Authorization: Bearer <REVALIDATE_SECRET>`. */
export const revalidateRequestSchema = z.object({
  tags: z.array(cacheTagSchema).min(1).max(200),
});
export type RevalidateRequest = z.infer<typeof revalidateRequestSchema>;
