import { z } from "zod";

import { slugSchema, timestampSchema } from "./common";

/** One public page by slug, with when its content last changed. */
export const sitemapEntrySchema = z.object({
  slug: slugSchema,
  updatedAt: timestampSchema,
});
export type SitemapEntry = z.infer<typeof sitemapEntrySchema>;

/**
 * `GET /sitemap`: the slug of every page search engines and agents should know about.
 * Books are the active editions; authors and series only those with at least one active
 * edition (the others have nothing to show). An author's or series' `updatedAt` is its
 * newest active edition's.
 */
export const sitemapSchema = z.object({
  books: z.array(sitemapEntrySchema),
  authors: z.array(sitemapEntrySchema),
  series: z.array(sitemapEntrySchema),
});
export type Sitemap = z.infer<typeof sitemapSchema>;
