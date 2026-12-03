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
 * Edition details (CHECKLIST 25.1): what makes this edition special, how big and heavy
 * it is, and from what age it's meant for. From Open Library at import where it says so
 * (film tie-ins, large print, sizes, "ab 12 Jahren"); otherwise set in the admin.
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

/** Height × width × depth in millimetres, as a book stands on a shelf. */
export const dimensionsSchema = z
  .object({
    heightMm: z.number().int().min(50).max(600),
    widthMm: z.number().int().min(30).max(450),
    depthMm: z.number().int().min(1).max(150),
  })
  .nullable();
export type Dimensions = z.infer<typeof dimensionsSchema>;
export const weightGramsSchema = z.number().int().min(10).max(10_000).nullable();
/** "Ab 12 Jahren" / "ages 12+": the youngest reader it's meant for. */
export const readingAgeMinSchema = z.number().int().min(0).max(18).nullable();

/**
 * One line of a table of contents (CHECKLIST 25.1), from Open Library where the edition
 * has one: nesting `level` 0–2, a `label` ("IV", "Kapitel 3", "Part One"), the `title`
 * and the `page` as printed ("xi", "312").
 */
export const tocEntrySchema = z.object({
  level: z.number().int().min(0).max(2),
  label: z.string().max(40).nullable(),
  title: z.string().min(1).max(300),
  page: z.string().max(12).nullable(),
});
export type TocEntry = z.infer<typeof tocEntrySchema>;
/** Empty when the source has none (most editions). */
export const tableOfContentsSchema = z.array(tocEntrySchema).max(150);

/**
 * A short quote from a review of this edition (CHECKLIST 25.1), entered by staff with
 * the source named. No free source has review text: quotes belong to their publishers,
 * so only what the shop may quote goes in. A link to the full review where there is one.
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

/**
 * An award the work won or was shortlisted for (CHECKLIST 25.1), from Wikidata ("award
 * received" / "nominated for", with the year where it's recorded). On the work, so every
 * edition shows it.
 */
export const awardSchema = z.object({
  name: z.string().min(1).max(200),
  result: z.enum(["won", "nominated"]),
  year: z.number().int().min(1800).max(2100).nullable(),
});
export type Award = z.infer<typeof awardSchema>;
/** Wins first, then by year; empty when Wikidata has none. */
export const awardsSchema = z.array(awardSchema).max(40);

/**
 * ★ Where to read the book free (CHECKLIST 25.1 "Read a sample"): the Internet Archive's
 * copy of this edition, from Open Library's preview data at import. `full`: public
 * domain, read it in the browser. `borrow`: a free loan with an Internet Archive
 * account. Null when there is nothing a shopper can open (most books; Open Library's
 * `restricted` copies are only for readers registered as print-disabled).
 */
export const readOnlineSchema = z
  .object({
    access: z.enum(["full", "borrow"]),
    url: z.url({ protocol: /^https$/, hostname: /^archive\.org$/ }),
  })
  .nullable();
export type ReadOnline = z.infer<typeof readOnlineSchema>;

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
  publishedYear: yearSchema,
  publisher: z.string(),
  priceCents: centsSchema,
  stock: z.number().int().nonnegative(),
  /**
   * The publisher no longer prints this edition (set by staff, CHECKLIST 25.1): at 0 stock
   * it is "Out of print" and won't come back; otherwise 0 stock is "Temporarily
   * unavailable". With stock left: the last copies.
   */
  outOfPrint: z.boolean(),
  isActive: z.boolean(),
  tags: z.array(z.string()),
  genre: genreRefSchema,
  /** Open Library cover id; null means the generated fallback cover. */
  coverId: z.number().int().nullable(),
  /** A custom cover uploaded in the admin (Cloudinary). Wins over `coverId`. */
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

/** Open Library cover sizes: S ≈ 45px, M ≈ 180px, L ≈ 500px wide. */
export type CoverSize = "S" | "M" | "L";

/**
 * The only way to build an Open Library cover URL: by cover id. Requests by ISBN (and
 * other identifiers except OLID) are rate-limited to 100 per 5 minutes per IP and then
 * return 403 (docs/DATA_SOURCES.md), so `/b/isbn/…` must never be used.
 */
export function openLibraryCoverUrl(coverId: number, size: CoverSize = "L"): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/**
 * The cover image for a book: a custom admin upload wins, then the Open Library cover
 * id. Null means "draw the generated fallback cover" (BookCover does).
 */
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

/** What book cards, cart lines and search results show. */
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

/** Another edition of the same work, for "Other formats" (paperback €12 · hardcover €24). */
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

/** `GET /books/:slug`. Inactive books are 404 for the public. */
export const bookDetailSchema = productSchema.omit({ isActive: true }).extend({
  work: workSchema,
  /** The work's awards and nominations, shown on every edition. */
  awards: awardsSchema,
  /** Other editions of the same work, never including this one. */
  otherEditions: z.array(editionRefSchema),
  /** Its series, or null (CHECKLIST 25.5). */
  series: bookSeriesSchema.nullable(),
});
export type BookDetail = z.infer<typeof bookDetailSchema>;

/* ── Catalog list ─────────────────────────────────────────────────────────── */

/** `newest`: publication year; `added`: when the shop added it (the homepage's "Recently added"). */
/**
 * Catalog sorts. `bestselling` = copies sold in paid orders over the last
 * `BESTSELLER_WINDOW_DAYS`; `title` A–Z as written; `author` by the first author's surname.
 */
/** The live catalog's discovery shelves (D11); Discover is the absence of one. */
export const catalogShelfSchema = z.enum([
  "new",
  "popular",
  "modern-fiction",
  "non-fiction",
  "classics",
]);
export type CatalogShelf = z.infer<typeof catalogShelfSchema>;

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

/**
 * Catalog age ranges (CHECKLIST 25.4), by the edition's stated reading age ("ab 8 Jahren"
 * = 8 falls in 6–8). Books with no stated age are for adults and match none of them.
 */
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

/**
 * `GET /books` query. Every filter lives in the URL, so a filtered catalog page can be
 * shared, bookmarked and crawled. Prices in cents, years as numbers.
 */
export const bookListQuerySchema = pageQuerySchema.extend({
  genre: slugSchema.optional(),
  author: slugSchema.optional(),
  /** Exact publisher name, any case ("carlsen" = "Carlsen"). */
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
  /** Defaults to true on the server: out-of-stock books are hidden unless asked for. */
  inStock: queryBooleanSchema.optional(),
  tag: z.string().min(1).max(50).optional(),
  ratingMin: z.coerce.number().min(0).max(5).optional(),
  /** Only books whose work won an award (not just a nomination). */
  awardWinner: queryBooleanSchema.optional(),
  sort: bookSortSchema.default("relevance"),
  /**
   * ★ A discovery shelf of the live catalog (docs/DECISIONS.md D11), on "All books" only:
   * none = Discover (a mix of six genre shelves), or new releases, the most read, modern
   * fiction, non-fiction or classics. Each is one real Open Library query.
   */
  shelf: catalogShelfSchema.optional(),
});
export type BookListQuery = z.infer<typeof bookListQuerySchema>;
/** What the client builds (before defaults and coercion). */
export type BookListQueryInput = z.input<typeof bookListQuerySchema>;

/**
 * Where a catalog page's books come from (D11), so the page can say what its count means:
 * - `open-library`: live discovery; `matchingWorks` is Open Library's number of matching
 *   works (approximate: it varies between requests, and some editions fail the shop's
 *   quality rules), `null` for the Discover mix, which has no single count. Pagination
 *   stops at `browsableWorks`, Open Library answers deeper pages too slowly.
 * - `shop`: the books already in Shelfwise answered, because a filter or sort is about the
 *   shop's own data (demo price, stock, ratings, awards…), or Open Library was unavailable.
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

/**
 * `GET /books/facets?genre=`: the catalog sidebar's publisher and author lists (in-stock
 * books in the genre, or all), A–Z with how many books each.
 */
export const catalogFacetsQuerySchema = z.object({ genre: slugSchema.optional() });
export const catalogFacetsResponseSchema = z.object({
  publishers: z.array(z.object({ name: z.string(), count: z.number().int().positive() })),
  authors: z.array(
    z.object({ slug: z.string(), name: z.string(), count: z.number().int().positive() }),
  ),
});
export type CatalogFacets = z.infer<typeof catalogFacetsResponseSchema>;
export type BookListResponse = z.infer<typeof bookListResponseSchema>;

/** `GET /books/:slug/similar`: nearest books by embedding, other editions excluded. */
export const similarBooksResponseSchema = z.object({
  items: z.array(productSummarySchema),
});
export type SimilarBooksResponse = z.infer<typeof similarBooksResponseSchema>;

/** `GET /books/:slug/notify-me`: whether the signed-in customer asked to hear when it's back. */
export const notifyMeStatusSchema = z.object({ subscribed: z.boolean() });
export type NotifyMeStatus = z.infer<typeof notifyMeStatusSchema>;
