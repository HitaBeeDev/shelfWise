import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { HardFilterContext } from "./hard-filters.js";
import { hardViolations } from "./hard-violations.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import type { RerankedResult } from "./rerank.js";

/** Re-checks ranked results against the hard constraints. None should fail; this is the last line of defence. */
@Injectable()
export class HardConstraintGuard {
  private readonly log = new Logger("Search");

  constructor(private readonly prisma: PrismaService) {}

  async check(results: RerankedResult[], parse: QueryParse, ctx: HardFilterContext) {
    if (results.length === 0) return results;
    const rows = await this.prisma.product.findMany({
      where: { id: { in: results.map((r) => r.edition.id) } },
      select: {
        id: true,
        isActive: true,
        stock: true,
        priceCents: true,
        pages: true,
        language: true,
        publishedYear: true,
        format: true,
        workId: true,
        genre: { select: { slug: true, parent: { select: { slug: true } } } },
        authors: { select: { authorId: true } },
      },
    });
    const books = new Map(rows.map((row) => [row.id, row]));
    return results.filter((result) => {
      const row = books.get(result.edition.id);
      const violations = row
        ? hardViolations(
            {
              ...row,
              genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
              authorIds: row.authors.map((a) => a.authorId),
            },
            parse.hard,
            ctx,
          )
        : ["inactive" as const];
      if (violations.length > 0) {
        this.log.error(`Dropped ${result.edition.id}: breaks ${violations.join(", ")}`);
      }
      return violations.length === 0;
    });
  }
}
