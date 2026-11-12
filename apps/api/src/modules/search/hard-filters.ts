import { Prisma } from "../../generated/prisma/client.js";
import type { HardConstraints } from "./parse-query.js";

/*
 * ★ Hard constraints are never relaxed (CHECKLIST 12.2). One definition, two uses:
 *
 * - `hardFilterSql()`: the WHERE clause every search query (vector, full-text, fallback)
 *   is built on. Fallbacks may drop soft preferences; they never get another WHERE.
 * - `hardViolations()`: the same rules in code. Search runs it over the final list as a
 *   last guard, and the eval counts violations (12.4 "0 results over budget …").
 *
 * Bounds are inclusive: "under €15" keeps a €15.00 book, "under 200 pages" a 200-page one.
 */

export interface HardFilterContext {
  /** The "by X" author, once resolved by trigram; unresolved means no author filter. */
  authorId?: string | null;
  /**
   * "like X": X's work is never a result, nor any work with an edition titled exactly like
   * X (the same book filed under two works, e.g. a translation).
   */
  excludeWorkIds?: readonly string[];
}

/** A book as far as the hard filters care. */
export interface FilterableBook {
  isActive: boolean;
  stock: number;
  priceCents: number;
  pages: number;
  language: string;
  publishedYear: number;
  format: string;
  workId: string;
  /** The book's genre slug and its parent's: a parent genre includes its children. */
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

/**
 * WHERE conditions over `products p` (joined to nothing else), all values bound as
 * parameters. Always active and in stock.
 */
export function hardFilterSql(hard: HardConstraints, ctx: HardFilterContext = {}): Prisma.Sql {
  const conditions: Prisma.Sql[] = [Prisma.sql`p.is_active`, Prisma.sql`p.stock > 0`];
  if (hard.priceMinCents !== undefined)
    conditions.push(Prisma.sql`p.price_cents >= ${hard.priceMinCents}`);
  if (hard.priceMaxCents !== undefined)
    conditions.push(Prisma.sql`p.price_cents <= ${hard.priceMaxCents}`);
  if (hard.pagesMax !== undefined) conditions.push(Prisma.sql`p.pages <= ${hard.pagesMax}`);
  if (hard.language) conditions.push(Prisma.sql`p.language = ${hard.language}`);
  if (hard.publishedYearMin !== undefined) {
    conditions.push(Prisma.sql`p.published_year >= ${hard.publishedYearMin}`);
  }
  if (hard.publishedYearMax !== undefined) {
    conditions.push(Prisma.sql`p.published_year <= ${hard.publishedYearMax}`);
  }
  if (hard.format) conditions.push(Prisma.sql`p.format = ${hard.format}::book_format`);
  if (hard.genre) {
    conditions.push(Prisma.sql`p.genre_id IN (
      SELECT g.id FROM genres g LEFT JOIN genres parent ON parent.id = g.parent_id
      WHERE g.slug = ${hard.genre} OR parent.slug = ${hard.genre})`);
  }
  if (ctx.authorId) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM product_authors pa
      WHERE pa.product_id = p.id AND pa.author_id = ${ctx.authorId}::uuid)`);
  }
  if (ctx.excludeWorkIds?.length) {
    const ids = ctx.excludeWorkIds.map((id) => Prisma.sql`${id}::uuid`);
    conditions.push(Prisma.sql`p.work_id NOT IN (${Prisma.join(ids)})`);
  }
  return Prisma.join(conditions, " AND ");
}

/** Every hard constraint `book` breaks; empty means it may be shown. */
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
