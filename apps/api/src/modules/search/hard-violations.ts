import type { HardFilterContext } from "./hard-filters.js";
import type { HardConstraints } from "./query-parse/parsed-query.js";

/** A book as the guard checks it; mirrors what hardFilterSql reads. */
export interface FilterableBook {
  isActive: boolean;
  stock: number;
  priceCents: number;
  pages: number;
  language: string;
  publishedYear: number;
  format: string;
  workId: string;
  /** Includes the parent genre's slug: a parent genre includes its children. */
  genreSlugs: readonly string[];
  authorIds: readonly string[];
}

export type Violation =
  | "inactive"
  | "out-of-stock"
  | "price"
  | "pages"
  | "language"
  | "year"
  | "format"
  | "genre"
  | "author"
  | "like-work";

export function hardViolations(
  book: FilterableBook,
  hard: HardConstraints,
  ctx: HardFilterContext = {},
): Violation[] {
  const v: Violation[] = [];
  if (!book.isActive) v.push("inactive");
  if (book.stock <= 0) v.push("out-of-stock");
  if (
    (hard.priceMinCents !== undefined && book.priceCents < hard.priceMinCents) ||
    (hard.priceMaxCents !== undefined && book.priceCents > hard.priceMaxCents)
  ) {
    v.push("price");
  }
  if (hard.pagesMax !== undefined && book.pages > hard.pagesMax) v.push("pages");
  if (hard.language && book.language !== hard.language) v.push("language");
  if (
    (hard.publishedYearMin !== undefined && book.publishedYear < hard.publishedYearMin) ||
    (hard.publishedYearMax !== undefined && book.publishedYear > hard.publishedYearMax)
  ) {
    v.push("year");
  }
  if (hard.format && book.format !== hard.format) v.push("format");
  if (hard.genre && !book.genreSlugs.includes(hard.genre)) v.push("genre");
  if (ctx.authorId && !book.authorIds.includes(ctx.authorId)) v.push("author");
  if (ctx.excludeWorkIds?.includes(book.workId)) v.push("like-work");
  return v;
}
