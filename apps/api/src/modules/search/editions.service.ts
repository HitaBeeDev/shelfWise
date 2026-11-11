import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { Edition } from "./group-by-work.js";

/** What groupByWork() needs: the hits' editions and every active edition of their works. */
@Injectable()
export class SearchEditionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** One query: all active editions of the works the hits belong to. */
  async load(hitIds: readonly string[]): Promise<{
    matched: Map<string, Edition>;
    editionsByWork: Map<string, Edition[]>;
  }> {
    const matched = new Map<string, Edition>();
    const editionsByWork = new Map<string, Edition[]>();
    if (hitIds.length === 0) return { matched, editionsByWork };
    const ids = new Set(hitIds);
    const rows = await this.prisma.product.findMany({
      where: { isActive: true, work: { editions: { some: { id: { in: [...ids] } } } } },
      select: {
        id: true,
        workId: true,
        slug: true,
        format: true,
        priceCents: true,
        stock: true,
        pages: true,
        ratingAvg: true,
        ratingCount: true,
      },
    });
    for (const row of rows) {
      if (ids.has(row.id)) matched.set(row.id, row);
      editionsByWork.set(row.workId, [...(editionsByWork.get(row.workId) ?? []), row]);
    }
    return { matched, editionsByWork };
  }
}
