import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { SearchClickInput, SearchResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

/**
 * Search analytics (CHECKLIST 12.3): one `SearchLog` row per search, keyed by the
 * response's `searchId`, and the first result the user opened. Feeds the admin's search
 * insights (top and zero-result queries, click-through) and the search eval.
 *
 * Privacy: rows carry no user id, IP or session (Datenschutzerklärung), only the query,
 * what it was understood as and what was shown.
 */
@Injectable()
export class SearchLogService {
  private readonly log = new Logger("SearchLog");

  constructor(private readonly prisma: PrismaService) {}

  /** Never fails the search it records: a failed insert is logged, not thrown. */
  async record(response: SearchResponse, latencyMs: number): Promise<void> {
    try {
      await this.prisma.searchLog.create({
        data: {
          id: response.searchId,
          query: response.query,
          parsedFilters: response.interpreted.parsed,
          resultIds: response.items.map((item) => item.id),
          latencyMs: Math.max(0, Math.round(latencyMs)),
        },
        select: { id: true },
      });
    } catch (error) {
      this.log.warn(`Search not logged: ${(error as Error).message}`);
    }
  }

  /**
   * A result was opened. Only a book that this search actually showed counts, and only
   * the first click: reloading or opening a second result doesn't rewrite it.
   */
  async recordClick(input: SearchClickInput): Promise<void> {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const [search, product] = await Promise.all([
      UUID.test(input.searchId)
        ? this.prisma.searchLog.findUnique({
            where: { id: input.searchId },
            select: { resultIds: true },
          })
        : null,
      this.prisma.product.findUnique({ where: { slug: input.productSlug }, select: { id: true } }),
    ]);
    if (!search || !product || !search.resultIds.includes(product.id)) {
      throw new NotFoundException("No such search result.");
    }
    await this.prisma.searchLog.updateMany({
      where: { id: input.searchId, clickedId: null },
      data: { clickedId: product.id },
    });
  }
}
