import { z } from "zod";

import { isFlaggedCover } from "../cover-review";
import { authorCreditSchema } from "./author";
import { bookSeriesSchema } from "./book-series";
import {
  bookFormatSchema,
  centsSchema,
  idSchema,
  isbn13Schema,
  languageSchema,
  pageQuerySchema,
  paginatedSchema,
  queryBooleanSchema,
  queryIntSchema,
  slugSchema,
  timestampSchema,
  yearSchema,
} from "./common";
import { genreRefSchema } from "./genre";
import { workSchema } from "./work";

/**
 * Imported from Open Library where the record says so (film tie-ins, large print, sizes,
 * "ab 12 Jahren"); otherwise set in the admin.
 */
export const editionFeatureSchema = z.enum([
  "illustrated",
  "annotated",
  "largePrint",
  "signed",
  "collectors",
  "anniversary",
  "movieTieIn",
]);
export type EditionFeature = z.infer<typeof editionFeatureSchema>;
export const EDITION_FEATURE_LABELS: Record<EditionFeature, string> = {
  illustrated: "Illustrated",
  annotated: "Annotated",
  largePrint: "Large print",
  signed: "Signed",
  collectors: "Collector's edition",
  anniversary: "Anniversary edition",
  movieTieIn: "Film tie-in",
};
export const editionFeaturesSchema = z
  .array(editionFeatureSchema)
  .refine((features) => new Set(features).size === features.length, "Each feature once");

/** Millimetres, as the book stands on a shelf. */
export const dimensionsSchema = z
  .object({
    heightMm: z.number().int().min(50).max(600),
    widthMm: z.number().int().min(30).max(450),
    depthMm: z.number().int().min(1).max(150),
  })
  .nullable();
export type Dimensions = z.infer<typeof dimensionsSchema>;
export const weightGramsSchema = z.number().int().min(10).max(10_000).nullable();
export const readingAgeMinSchema = z.number().int().min(0).max(18).nullable();

/** `label` and `page` are kept as printed ("IV", "Kapitel 3"; "xi", "312"). */
export const tocEntrySchema = z.object({
  level: z.number().int().min(0).max(2),
  label: z.string().max(40).nullable(),
  title: z.string().min(1).max(300),
  page: z.string().max(12).nullable(),
});
export type TocEntry = z.infer<typeof tocEntrySchema>;
export const tableOfContentsSchema = z.array(tocEntrySchema).max(150);

/**
 * Entered by staff with the source named. No free source has review text, so only quotes
 * the shop may use go in.
 */
export const editorialReviewSchema = z.object({
  quote: z.string().trim().min(1).max(400),
  source: z.string().trim().min(1).max(120),
  url: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable(),
});
export type EditorialReview = z.infer<typeof editorialReviewSchema>;
export const editorialReviewsSchema = z.array(editorialReviewSchema).max(6);

/** From Wikidata ("award received" / "nominated for"). Stored on the work, not the edition. */
export const awardSchema = z.object({
  name: z.string().min(1).max(200),
  result: z.enum(["won", "nominated"]),
  year: z.number().int().min(1800).max(2100).nullable(),
});
export type Award = z.infer<typeof awardSchema>;
/** Wins first, then by year. */
export const awardsSchema = z.array(awardSchema).max(40);

/**
 * The Internet Archive copy behind "Read a sample", from Open Library's preview data.
 * `full` is public domain; `borrow` needs a free Internet Archive account. Open Library's
 * `restricted` copies are only for print-disabled readers, so they count as none.
 */
export const readOnlineSchema = z
  .object({
    access: z.enum(["full", "borrow"]),
    url: z.url({ protocol: /^https$/, hostname: /^archive\.org$/ }),
  })
  .nullable();
export type ReadOnline = z.infer<typeof readOnlineSchema>;

/**
 * One edition with one ISBN (DECISIONS D5); the UI calls it a book. No sale price field
 * because of fixed book prices (DECISIONS D6).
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
  publishedYear: yearSchema,
  publisher: z.string(),
  priceCents: centsSchema,
  stock: z.number().int().nonnegative(),
  /** Set by staff. Decides whether 0 stock reads "Out of print" or "Temporarily unavailable". */
  outOfPrint: z.boolean(),
  isActive: z.boolean(),
  tags: z.array(z.string()),
  genre: genreRefSchema,
  /** Null means the generated fallback cover. */
  coverId: z.number().int().nullable(),
  /** Admin upload (Cloudinary); wins over `coverId`. */
  coverUrl: z.url().nullable(),
  readOnline: readOnlineSchema,
  editionFeatures: editionFeaturesSchema,
  dimensions: dimensionsSchema,
  weightGrams: weightGramsSchema,
  readingAgeMin: readingAgeMinSchema,
  tableOfContents: tableOfContentsSchema,
  editorialReviews: editorialReviewsSchema,
  authors: z.array(authorCreditSchema),
  /** Denormalized "Haruki Murakami, Jay Rubin" for display and full-text search. */
  authorNames: z.string(),
  ratingAvg: z.number().min(0).max(5),
  ratingCount: z.number().int().nonnegative(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Product = z.infer<typeof productSchema>;

/** S ≈ 45px, M ≈ 180px, L ≈ 500px wide. */
export type CoverSize = "S" | "M" | "L";

/**
 * Always by cover id: Open Library limits requests by ISBN (and most other identifiers) to
 * 100 per 5 minutes per IP, then returns 403 (docs/DATA_SOURCES.md).
 */
export function openLibraryCoverUrl(coverId: number, size: CoverSize = "L"): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/** Null means BookCover draws the generated fallback cover. */
export function coverImageUrl(
  book: { coverUrl: string | null; coverId: number | null },
  size: CoverSize = "L",
): string | null {
  if (book.coverUrl) return book.coverUrl;
  // A cover taken out after review shows the shop's typographic cover instead.
  return book.coverId && !isFlaggedCover(book.coverId)
    ? openLibraryCoverUrl(book.coverId, size)
    : null;
}

export const productSummarySchema = productSchema.pick({
  id: true,
  slug: true,
  workId: true,
  title: true,
  authorNames: true,
  format: true,
  language: true,
  pages: true,
  priceCents: true,
  stock: true,
  coverId: true,
  coverUrl: true,
  genre: true,
  ratingAvg: true,
  ratingCount: true,
});
export type ProductSummary = z.infer<typeof productSummarySchema>;

export const editionRefSchema = productSchema.pick({
  id: true,
  slug: true,
  isbn: true,
  format: true,
  language: true,
  priceCents: true,
  stock: true,
  outOfPrint: true,
});
export type EditionRef = z.infer<typeof editionRefSchema>;

/** Inactive books are 404 for the public. */
export const bookDetailSchema = productSchema.omit({ isActive: true }).extend({
  work: workSchema,
  awards: awardsSchema,
  /** Never includes this edition. */
  otherEditions: z.array(editionRefSchema),
  series: bookSeriesSchema.nullable(),
});
export type BookDetail = z.infer<typeof bookDetailSchema>;

/** The live catalog's discovery shelves (D11); Discover is the absence of one. */
export const catalogShelfSchema = z.enum([
  "new",
  "popular",
  "modern-fiction",
  "non-fiction",
  "classics",
]);
export type CatalogShelf = z.infer<typeof catalogShelfSchema>;

/**
 * `newest`: publication year; `added`: when the shop added it. `bestselling`: copies sold in
 * paid orders over the last `BESTSELLER_WINDOW_DAYS`; `author`: by the first author's surname.
 */
export const bookSortSchema = z.enum([
  "relevance",
  "price_asc",
  "price_desc",
  "newest",
  "rating",
  "added",
  "bestselling",
  "title",
  "author",
]);
export const BESTSELLER_WINDOW_DAYS = 90;
export type BookSort = z.infer<typeof bookSortSchema>;

/** By the edition's stated reading age. Books without one count as adult and match none. */
export const AGE_RANGES = {
  "0-5": { label: "Up to 5 years", minAge: 0, maxAge: 5 },
  "6-8": { label: "6–8 years", minAge: 6, maxAge: 8 },
  "9-11": { label: "9–11 years", minAge: 9, maxAge: 11 },
  "12+": { label: "12 years and up", minAge: 12, maxAge: 18 },
} as const;
export const ageRangeSchema = z.enum(["0-5", "6-8", "9-11", "12+"]);
export type AgeRange = z.infer<typeof ageRangeSchema>;

/** Signed copies, and editions made special (collector's, anniversary, illustrated, annotated). */
export const editionFilterSchema = z.enum(["signed", "special"]);
export type EditionFilter = z.infer<typeof editionFilterSchema>;
export const SPECIAL_EDITION_FEATURES = [
  "collectors",
  "anniversary",
  "illustrated",
  "annotated",
] as const satisfies readonly EditionFeature[];

/** Every filter lives in the URL so filtered catalog pages can be shared and crawled. */
export const bookListQuerySchema = pageQuerySchema.extend({
  genre: slugSchema.optional(),
  author: slugSchema.optional(),
  /** Exact name, case-insensitive. */
  publisher: z.string().trim().min(1).max(120).optional(),
  age: ageRangeSchema.optional(),
  edition: editionFilterSchema.optional(),
  priceMinCents: queryIntSchema.nonnegative().optional(),
  priceMaxCents: queryIntSchema.nonnegative().optional(),
  format: bookFormatSchema.optional(),
  language: languageSchema.optional(),
  pagesMin: queryIntSchema.positive().optional(),
  pagesMax: queryIntSchema.positive().optional(),
  publishedAfter: queryIntSchema.optional(),
  publishedBefore: queryIntSchema.optional(),
  /** The server defaults this to true. */
  inStock: queryBooleanSchema.optional(),
  tag: z.string().min(1).max(50).optional(),
  ratingMin: z.coerce.number().min(0).max(5).optional(),
  /** Won, not just nominated. */
  awardWinner: queryBooleanSchema.optional(),
  sort: bookSortSchema.default("relevance"),
  /** "All books" only (D11). Omitted means Discover, a mix of six genre shelves. */
  shelf: catalogShelfSchema.optional(),
});
export type BookListQuery = z.infer<typeof bookListQuerySchema>;
export type BookListQueryInput = z.input<typeof bookListQuerySchema>;

/**
 * Where a catalog page's books come from (D11), so the page can say what its count means:
 * - `open-library`: `matchingWorks` is approximate (it varies between requests, and some
 *   editions fail the shop's quality rules) and null for the Discover mix. Pagination stops
 *   at `browsableWorks` because Open Library answers deeper pages too slowly.
 * - `shop`: a filter or sort needs the shop's own data (price, stock, ratings), or Open
 *   Library was unavailable.
 */
export const catalogSourceSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("open-library"),
    matchingWorks: z.number().int().nonnegative().nullable(),
    browsableWorks: z.number().int().nonnegative(),
  }),
  z.object({
    source: z.literal("shop"),
    reason: z.enum(["shop-data", "unavailable", "live-off"]),
  }),
]);
export type CatalogSource = z.infer<typeof catalogSourceSchema>;

export const bookListResponseSchema = paginatedSchema(productSummarySchema).extend({
  catalog: catalogSourceSchema,
});

/** Counts only in-stock books. */
export const catalogFacetsQuerySchema = z.object({ genre: slugSchema.optional() });
export const catalogFacetsResponseSchema = z.object({
  publishers: z.array(z.object({ name: z.string(), count: z.number().int().positive() })),
  authors: z.array(
    z.object({ slug: z.string(), name: z.string(), count: z.number().int().positive() }),
  ),
});
export type CatalogFacets = z.infer<typeof catalogFacetsResponseSchema>;
export type BookListResponse = z.infer<typeof bookListResponseSchema>;

/** Nearest by embedding; other editions of the same work are excluded. */
export const similarBooksResponseSchema = z.object({
  items: z.array(productSummarySchema),
});
export type SimilarBooksResponse = z.infer<typeof similarBooksResponseSchema>;

export const notifyMeStatusSchema = z.object({ subscribed: z.boolean() });
export type NotifyMeStatus = z.infer<typeof notifyMeStatusSchema>;
