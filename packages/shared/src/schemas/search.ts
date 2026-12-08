import { z } from "zod";

import { authorRefSchema } from "./author";
import {
  bookFormatSchema,
  centsSchema,
  idSchema,
  languageSchema,
  pageInfoSchema,
  pageQuerySchema,
  slugSchema,
} from "./common";
import { genreRefSchema } from "./genre";
import { editionRefSchema, productSummarySchema } from "./product";

export const SEARCH_QUERY_MAX_LENGTH = 200;

/** Each becomes a removable chip in the UI. */
export const searchConstraintSchema = z.enum([
  "price",
  "pages",
  "language",
  "author",
  "genre",
  "format",
  "year",
  "like",
  // Soft preferences reorder results but never filter them.
  "short",
  "gift",
]);
export type SearchConstraint = z.infer<typeof searchConstraintSchema>;

/**
 * `ignore` lists constraints the user removed by clicking a chip (`ignore=price,language`).
 */
export const searchQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(SEARCH_QUERY_MAX_LENGTH),
  ignore: z
    .string()
    .optional()
    .transform((value) =>
      (value ?? "")
        .split(",")
        .map((part) => part.trim())
        .filter((part) => searchConstraintSchema.safeParse(part).success),
    )
    .pipe(z.array(searchConstraintSchema)),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type SearchQueryInput = z.input<typeof searchQuerySchema>;

/**
 * Hard constraints are filters that are never relaxed; soft preferences only boost ranking.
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
  /** From "like The Hobbit": the title whose embedding seeds the query. */
  likeTitle: z.string().min(1).optional(),
  /** What's left for the semantic half. */
  semanticText: z.string(),
});
export type ParsedQuery = z.infer<typeof parsedQuerySchema>;

export const searchChipSchema = z.object({
  constraint: searchConstraintSchema,
  label: z.string().min(1),
});
export type SearchChip = z.infer<typeof searchChipSchema>;

/**
 * Unknown chips are dropped rather than failing (docs/DEPLOYMENT.md "Contract changes"): a
 * tab opened before a deploy keeps the old website code for hours and must still show the
 * search. Only this display-only list is lenient; anything the website acts on stays strict.
 */
const knownChipsSchema = z.preprocess(
  (value) =>
    Array.isArray(value) ? value.filter((chip) => searchChipSchema.safeParse(chip).success) : value,
  z.array(searchChipSchema),
);

export const searchInterpretationSchema = z.object({
  parsed: parsedQuerySchema,
  /** In display order, without ignored constraints. */
  chips: knownChipsSchema,
  /** Resolved by trigram title match. */
  likeBook: productSummarySchema
    .pick({ id: true, slug: true, title: true, authorNames: true })
    .nullable(),
  /** Resolved typo-tolerantly ("Murakmi" → Haruki Murakami). */
  author: authorRefSchema.nullable(),
});
export type SearchInterpretation = z.infer<typeof searchInterpretationSchema>;

/** One edition per work; the others are listed as "also in hardcover". */
export const searchResultItemSchema = productSummarySchema.extend({
  matchReasons: z.array(z.string()),
  alsoAvailableIn: z.array(editionRefSchema.pick({ slug: true, format: true, priceCents: true })),
});
export type SearchResultItem = z.infer<typeof searchResultItemSchema>;

export const RELATED_GENRES_MAX = 4;

export const searchResponseSchema = z.object({
  /** Sent back with result clicks so `SearchLog` can measure click-through. */
  searchId: idSchema,
  query: z.string(),
  interpreted: searchInterpretationSchema,
  items: z.array(searchResultItemSchema),
  pageInfo: pageInfoSchema,
  /** Set when `items` is empty: soft preferences are relaxed, never price, pages, language or author. */
  fallback: z
    .object({
      relaxedSoftPreferences: z.boolean(),
      suggestions: z.array(productSummarySchema),
      /** Only when the corrected query finds books. */
      didYouMean: z.string().nullable(),
      relatedGenres: z.array(genreRefSchema).max(RELATED_GENRES_MAX),
    })
    .nullable(),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const searchSuggestQuerySchema = z.object({
  q: z.string().trim().min(2).max(SEARCH_QUERY_MAX_LENGTH),
});
export const searchSuggestResponseSchema = z.object({
  books: z.array(
    productSummarySchema.pick({
      id: true,
      slug: true,
      title: true,
      authorNames: true,
      coverId: true,
      coverUrl: true,
      genre: true,
      priceCents: true,
    }),
  ),
  authors: z.array(authorRefSchema),
  /** Matched by name or alias ("Krimi" → Mystery & Crime). */
  genres: z.array(genreRefSchema),
});
export type SearchSuggestResponse = z.infer<typeof searchSuggestResponseSchema>;

export const POPULAR_SEARCHES_MAX = 6;

/**
 * Only queries that found books, normalised.
 */
export const searchPopularResponseSchema = z.object({
  queries: z.array(z.string()).max(POPULAR_SEARCHES_MAX),
});
export type SearchPopularResponse = z.infer<typeof searchPopularResponseSchema>;

export const searchClickInputSchema = z.object({
  searchId: idSchema,
  productSlug: slugSchema,
  /** 0-based. */
  position: z.number().int().nonnegative(),
});
export type SearchClickInput = z.infer<typeof searchClickInputSchema>;

/**
 * Promised in the privacy policy, which shows this number: SearchLog rows are deleted
 * after this many days.
 */
export const SEARCH_LOG_RETENTION_DAYS = 90;
