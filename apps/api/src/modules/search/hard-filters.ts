import { Prisma } from "../../generated/prisma/client.js";
import type { HardConstraints } from "./query-parse/parsed-query.js";

/*
 * Hard constraints, never relaxed, defined once for SQL (`hardFilterSql`) and once in code
 * (`hardViolations` in hard-violations.ts, the final guard and the eval's violation count). Keep the two in
 * step. Bounds are inclusive.
 */

export interface HardFilterContext {
  /** Unresolved means no author filter. */
  authorId?: string | null;
  /** "like X" never returns X, including when it's filed under two works. */
  excludeWorkIds?: readonly string[];
}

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
