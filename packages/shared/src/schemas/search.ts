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

/** What `parseQuery()` can extract. Each one becomes a removable chip in the UI. */
export const searchConstraintSchema = z.enum([
  "price",
  "pages",
  "language",
  "author",
  "genre",
  "format",
  "year",
  "like",
  // Soft preferences: they reorder, never filter ("short", "for a train ride", "as a gift").
  "short",
  "gift",
]);
export type SearchConstraint = z.infer<typeof searchConstraintSchema>;

/**
 * `GET /search` query. `ignore` lists constraints the user removed by clicking a chip's ×:
 * "under €15 cozy mystery" with `ignore=price` searches as if the price wasn't there.
 * Comma-separated in the URL (`ignore=price,language`).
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
 * What `parseQuery()` understood. Hard constraints are filters that are never relaxed;
 * soft preferences only boost the ranking.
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

/** One "interpreted" chip: "Under €15", "In German", "Like: The Hobbit". */
export const searchChipSchema = z.object({
  constraint: searchConstraintSchema,
  label: z.string().min(1),
});
export type SearchChip = z.infer<typeof searchChipSchema>;

/**
 * ★ Chips a reader doesn't know are dropped, not an error (docs/DEPLOYMENT.md "Contract
 * changes"). A browser tab opened before a deploy keeps the old website code for hours;
 * when the API learns a new chip (`short`, `gift`), that tab must still show the search,
 * just without the chip it can't draw. Only for this display-only list: anything the
 * website acts on stays strict. The API sends only its own (typed) values, so it never
 * drops one of its own.
 */
const knownChipsSchema = z.preprocess(
  (value) =>
    Array.isArray(value) ? value.filter((chip) => searchChipSchema.safeParse(chip).success) : value,
  z.array(searchChipSchema),
);

export const searchInterpretationSchema = z.object({
  parsed: parsedQuerySchema,
  /** Active chips, in display order. Removed (ignored) constraints are not included. */
  chips: knownChipsSchema,
  /** The book "like X" resolved to, by trigram title match. */
  likeBook: productSummarySchema
    .pick({ id: true, slug: true, title: true, authorNames: true })
    .nullable(),
  /** The author "by X" resolved to, typo-tolerant ("Murakmi" → Haruki Murakami). */
  author: authorRefSchema.nullable(),
});
export type SearchInterpretation = z.infer<typeof searchInterpretationSchema>;

/** One result: one edition per work, with the others listed as "also in hardcover". */
export const searchResultItemSchema = productSummarySchema.extend({
  /** "Why this result": ["mystery", "winter", "under €15"]. */
  matchReasons: z.array(z.string()),
  alsoAvailableIn: z.array(editionRefSchema.pick({ slug: true, format: true, priceCents: true })),
});
export type SearchResultItem = z.infer<typeof searchResultItemSchema>;

/** Genre links on the zero-result page. */
export const RELATED_GENRES_MAX = 4;

export const searchResponseSchema = z.object({
  /** Echo this back with result clicks, so `SearchLog` can measure click-through. */
  searchId: idSchema,
  query: z.string(),
  interpreted: searchInterpretationSchema,
  items: z.array(searchResultItemSchema),
  pageInfo: pageInfoSchema,
  /**
   * Set when `items` is empty: soft preferences were relaxed (never price, pages,
   * language or author) and these popular in-budget books are suggested instead.
   */
  fallback: z
    .object({
      relaxedSoftPreferences: z.boolean(),
      suggestions: z.array(productSummarySchema),
      /** The query with misspelt words corrected ("sapins" → "sapiens"), only if it finds books. */
      didYouMean: z.string().nullable(),
      /** Genres to browse instead: named in the query, or where the nearest books are. */
      relatedGenres: z.array(genreRefSchema).max(RELATED_GENRES_MAX),
    })
    .nullable(),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;

/** `GET /search/suggest?q=`: the instant dropdown. Short, so it's fast to render. */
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
  /** Genres with books, matched by name or another name ("Krimi" → Mystery & Crime). */
  genres: z.array(genreRefSchema),
});
export type SearchSuggestResponse = z.infer<typeof searchSuggestResponseSchema>;

/** Most popular searches shown in the empty search box. */
export const POPULAR_SEARCHES_MAX = 6;

/**
 * `GET /search/popular`: what shoppers searched for most lately, for the empty search
 * box. Lowercased, spaces collapsed; only queries that found books.
 */
export const searchPopularResponseSchema = z.object({
  queries: z.array(z.string()).max(POPULAR_SEARCHES_MAX),
});
export type SearchPopularResponse = z.infer<typeof searchPopularResponseSchema>;

/** `POST /search/clicks`: a result was opened. */
export const searchClickInputSchema = z.object({
  searchId: idSchema,
  productSlug: slugSchema,
  /** 0-based rank of the result on the page. */
  position: z.number().int().nonnegative(),
});
export type SearchClickInput = z.infer<typeof searchClickInputSchema>;

/**
 * ★ Privacy promise (Datenschutzerklärung): SearchLog rows are deleted after this many
 * days by the API's maintenance job. The privacy page shows this same number.
 */
export const SEARCH_LOG_RETENTION_DAYS = 90;
