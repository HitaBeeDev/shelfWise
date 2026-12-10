import { Injectable } from "@nestjs/common";
import type { SearchQuery, SearchResultItem } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import { LiveCandidatesService } from "./live-candidates.js";
import { parseQuery } from "./parse-query.js";
import type { CachedSearch } from "./search-cache.js";
import { interpretation } from "./search-interpretation.js";

/** Exactly that edition or nothing: no fallback shelf, since the reader wants one book. */
@Injectable()
export class IsbnSearch {
  constructor(
    private readonly prisma: PrismaService,
    private readonly candidates: LiveCandidatesService,
  ) {}

  async find(query: SearchQuery, isbn: string): Promise<CachedSearch> {
    const find = () =>
      this.prisma.product.findFirst({ where: { isbn, isActive: true }, select: summarySelect });
    let row = await find();
    // Not in the shop yet: Open Library's edition, saved as a shop book (D11).
    if (!row && (await this.candidates.byIsbn(isbn))) row = await find();
    const items: SearchResultItem[] =
      row && query.page === 1
        ? [{ ...toSummary(row), matchReasons: [`ISBN ${isbn}`], alsoAvailableIn: [] }]
        : [];
    const total = row ? 1 : 0;
    return {
      query: query.q,
      interpreted: { ...interpretation(parseQuery(""), null, null), chips: [] },
      items,
      pageInfo: { page: query.page, limit: query.limit, totalItems: total, totalPages: total },
      fallback: null,
    };
  }
}
