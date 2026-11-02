import { z } from "zod";

import { authorCreditSchema } from "./author";
import {
  bookFormatSchema,
  centsSchema,
  idSchema,
  isbn13Schema,
  languageSchema,
  slugSchema,
  timestampSchema,
} from "./common";

/**
 * A product is one edition with one ISBN (DECISIONS D5). The UI calls it a book.
 * No sale price field: Buchpreisbindung (DECISIONS D6).
 */
export const productSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  isbn: isbn13Schema,
  workId: idSchema,
  title: z.string().min(1),
  subtitle: z.string().nullable(),
  description: z.string(),
  format: bookFormatSchema,
  pages: z.number().int().positive(),
  language: languageSchema,
  publishedYear: z.number().int(),
  publisher: z.string(),
  priceCents: centsSchema,
  stock: z.number().int().nonnegative(),
  isActive: z.boolean(),
  tags: z.array(z.string()),
  genreId: idSchema,
  /** Open Library cover id; null means the generated fallback cover. */
  coverId: z.number().int().nullable(),
  authors: z.array(authorCreditSchema),
  /** Denormalized "Haruki Murakami, Jay Rubin" for display and full-text search. */
  authorNames: z.string(),
  ratingAvg: z.number().min(0).max(5),
  ratingCount: z.number().int().nonnegative(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Product = z.infer<typeof productSchema>;

/** The slice of a product that cards, cart lines and search results show. */
export const productSummarySchema = productSchema.pick({
  id: true,
  slug: true,
  title: true,
  authorNames: true,
  format: true,
  language: true,
  priceCents: true,
  coverId: true,
  stock: true,
});
export type ProductSummary = z.infer<typeof productSummarySchema>;
