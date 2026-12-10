import { Injectable } from "@nestjs/common";
import type { ProductSummary } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";
import type { SeriesRef } from "./match-reasons.js";

/** Loads what a results page shows for each ranked edition. */
@Injectable()
export class SearchResultBooks {
  constructor(private readonly prisma: PrismaService) {}

  async summaries(ids: string[]): Promise<Map<string, ProductSummary>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: summarySelect,
    });
    return new Map(rows.map((row) => [row.id, toSummary(row)]));
  }

  async seriesOf(ids: string[]): Promise<Map<string, SeriesRef>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        work: { select: { seriesPosition: true, series: { select: { name: true } } } },
      },
    });
    return new Map(
      rows.flatMap(({ id, work }) =>
        work.series && work.seriesPosition
          ? [[id, { name: work.series.name, position: work.seriesPosition }] as const]
          : [],
      ),
    );
  }
}
