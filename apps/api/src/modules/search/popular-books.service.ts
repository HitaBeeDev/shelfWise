import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { type RelaxedConstraint, relaxForFallback } from "./fallback.js";
import { type HardFilterContext, hardFilterSql } from "./hard-filters.js";
import type { HardConstraints } from "./parse-query.js";

export const FALLBACK_LIMIT = 8;

export interface ZeroResultFallback {
  /** True when something was dropped to find these (genre, format, year, soft wishes). */
  relaxedSoftPreferences: boolean;
  relaxed: RelaxedConstraint[];
  /** Popular books within budget, one edition per work, best first. */
  productIds: string[];
}

/**
 * The zero-result fallback (CHECKLIST 12.3): when nothing matched, relax everything but
 * price, pages, language and author, and suggest the most popular books that still fit.
 * "Popular" = most ratings, then best rated: a measure of what readers actually picked.
 */
@Injectable()
export class PopularBooksService {
  constructor(private readonly prisma: PrismaService) {}

  async zeroResultFallback(
    hard: HardConstraints,
    soft: { preferShort: boolean; preferHardcover: boolean },
    ctx: HardFilterContext = {},
    limit = FALLBACK_LIMIT,
  ): Promise<ZeroResultFallback> {
    const { hard: kept, relaxed } = relaxForFallback(hard);
    return {
      relaxedSoftPreferences: relaxed.length > 0 || soft.preferShort || soft.preferHardcover,
      relaxed,
      productIds: await this.popular(kept, ctx, limit),
    };
  }

  /** Most-rated books passing the filters, one per work (its most-rated edition). */
  async popular(hard: HardConstraints, ctx: HardFilterContext = {}, limit = FALLBACK_LIMIT) {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM (
        SELECT DISTINCT ON (p.work_id) p.id::text, p.rating_count, p.rating_avg
        FROM products p
        WHERE ${hardFilterSql(hard, ctx)}
        ORDER BY p.work_id, p.rating_count DESC, p.rating_avg DESC, p.id
      ) best_per_work
      ORDER BY rating_count DESC, rating_avg DESC, id
      LIMIT ${limit}`;
    return rows.map((row) => row.id);
  }
}
