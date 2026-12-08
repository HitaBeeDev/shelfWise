import { Prisma } from "../../generated/prisma/client.js";
import type { HardConstraints } from "./parse-query.js";

/*
 * Hard constraints, never relaxed, defined once for SQL (`hardFilterSql`) and once in code
 * (`hardViolations`, the final guard and the eval's violation count). Keep the two in
 * step. Bounds are inclusive.
 */

export interface HardFilterContext {
  /** Unresolved means no author filter. */
  authorId?: string | null;
  /** "like X" never returns X, including when it's filed under two works. */
  excludeWorkIds?: readonly string[];
}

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

/**
 * Over `products p`; all values bound as parameters. Always active and in stock.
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
