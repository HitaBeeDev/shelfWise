import { z } from "zod";

import { slugSchema, timestampSchema } from "./common";

export const sitemapEntrySchema = z.object({
  slug: slugSchema,
  updatedAt: timestampSchema,
});
export type SitemapEntry = z.infer<typeof sitemapEntrySchema>;

/**
 * Authors and series appear only with at least one active edition; their `updatedAt` is
 * that of their newest active edition.
 */
export const sitemapSchema = z.object({
  books: z.array(sitemapEntrySchema),
  authors: z.array(sitemapEntrySchema),
  series: z.array(sitemapEntrySchema),
});
export type Sitemap = z.infer<typeof sitemapSchema>;
