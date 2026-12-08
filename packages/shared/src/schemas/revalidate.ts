import { z } from "zod";

/**
 * Shared by the web app's `"use cache"` reads and the API, which sends them after admin
 * writes so both the Redis keys and the Next.js pages drop stale data.
 */
export const cacheTags = {
  books: "books",
  genres: "genres",
  /** One tag for all collections: the homepage shows them together. */
  collections: "collections",
  book: (slug: string) => `book:${slug}`,
  work: (id: string) => `work:${id}`,
  author: (slug: string) => `author:${slug}`,
  genre: (slug: string) => `genre:${slug}`,
} as const;

/** Anything else is refused, so the route can't be used to probe. */
export const cacheTagSchema = z
  .string()
  .regex(
    /^(?:books|genres|collections|(?:book|author|genre):[a-z0-9]+(?:-[a-z0-9]+)*|work:[A-Za-z0-9_-]+)$/,
    "Unknown cache tag",
  );

export const REVALIDATE_PATH = "/api/revalidate";

/** Sent with `Authorization: Bearer <REVALIDATE_SECRET>`. */
export const revalidateRequestSchema = z.object({
  tags: z.array(cacheTagSchema).min(1).max(200),
});
export type RevalidateRequest = z.infer<typeof revalidateRequestSchema>;
