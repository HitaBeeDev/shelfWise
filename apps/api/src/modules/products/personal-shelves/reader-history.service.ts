import { Injectable } from "@nestjs/common";
import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import type { ShelfPick, Signals } from "./shelf-signals.js";

/** Consent, recently viewed books and a guest's browser lists. */
@Injectable()
export class ReaderHistory {
  constructor(private readonly prisma: PrismaService) {}

  async consented(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { personalizedAt: true },
    });
    return user?.personalizedAt != null;
  }

  async storedViews(userId: string): Promise<string[]> {
    const rows = await this.prisma.recentlyViewed.findMany({
      where: { userId, user: { rememberViews: true } },
      orderBy: [{ viewedAt: "desc" }, { productId: "asc" }],
      take: RECENTLY_VIEWED_MAX,
      select: { productId: true },
    });
    return rows.map((r) => r.productId);
  }

  async recentlyViewed(viewed: readonly string[]): Promise<ShelfPick[]> {
    const ids = viewed.filter(isUuid);
    if (ids.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, workId: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [{ id, workId: row.workId, reason: { type: "recent" } as const }] : [];
    });
  }

  /** A guest's "not interested" list, kept in their browser. */
  async guestDismissed(ids: readonly string[]): Promise<Signals["dismissed"]> {
    const valid = ids.filter(isUuid);
    if (valid.length === 0) return [];
    const rows = await this.prisma.product.findMany({
      where: { id: { in: valid } },
      select: { id: true, workId: true, title: true },
    });
    return rows.map((r) => ({ productId: r.id, workId: r.workId, title: r.title }));
  }
}
