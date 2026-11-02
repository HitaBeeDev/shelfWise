import { z } from "zod";

import { bookFormatSchema, centsSchema, languageSchema } from "./common";

export const SEARCH_QUERY_MAX_LENGTH = 200;

export const searchQueryInputSchema = z.object({
  q: z.string().trim().min(1).max(SEARCH_QUERY_MAX_LENGTH),
});
export type SearchQueryInput = z.infer<typeof searchQueryInputSchema>;

/**
 * What `parseQuery()` understood. Hard constraints are filters that are never
 * relaxed; soft preferences only boost the ranking.
 */
export const parsedQuerySchema = z.object({
  hard: z.object({
    priceMinCents: centsSchema.optional(),
    priceMaxCents: centsSchema.optional(),
    pagesMax: z.number().int().positive().optional(),
    language: languageSchema.optional(),
    publishedYearMin: z.number().int().optional(),
    publishedYearMax: z.number().int().optional(),
    format: bookFormatSchema.optional(),
    author: z.string().min(1).optional(),
    genre: z.string().min(1).optional(),
  }),
  soft: z.object({
    preferShort: z.boolean(),
    preferHardcover: z.boolean(),
  }),
  /** "like The Hobbit": the title whose embedding seeds the query. */
  likeTitle: z.string().min(1).optional(),
  /** What's left for the semantic half, e.g. "cozy set in winter". */
  semanticText: z.string(),
});
export type ParsedQuery = z.infer<typeof parsedQuerySchema>;
