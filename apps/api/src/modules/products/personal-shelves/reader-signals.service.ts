import { Injectable } from "@nestjs/common";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { PURCHASED_STATUSES } from "../../orders/purchased-statuses.js";
import { toSignals } from "./reader-signal-rows.js";
import type { Signals } from "./shelf-signals.js";

/** What a reader's own activity says about their taste. */
@Injectable()
export class ReaderSignals {
  constructor(private readonly prisma: PrismaService) {}

  async of(userId: string): Promise<Signals> {
    const authorsOf = {
      authors: { where: { role: "AUTHOR" }, select: { authorId: true } },
    } satisfies Prisma.ProductSelect;
    const [items, reviews, interests, dismissed] = await Promise.all([
      this.prisma.orderItem.findMany({
        where: { order: { userId, status: { in: PURCHASED_STATUSES } }, productId: { not: null } },
        orderBy: [{ order: { createdAt: "desc" } }, { id: "asc" }],
        select: {
          product: {
            select: {
              id: true,
              workId: true,
              title: true,
              language: true,
              ...authorsOf,
              work: { select: { seriesId: true, seriesPosition: true, seriesCovers: true } },
            },
          },
        },
      }),
      this.prisma.review.findMany({
        where: { userId },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          rating: true,
          product: { select: { id: true, workId: true, title: true, ...authorsOf } },
        },
      }),
      this.prisma.userInterest.findMany({ where: { userId }, select: { genreId: true } }),
      this.prisma.dismissedWork.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { workId: "asc" }],
        select: {
          workId: true,
          work: {
            select: {
              editions: { orderBy: { id: "asc" }, take: 1, select: { id: true, title: true } },
            },
          },
        },
      }),
    ]);
    return toSignals({ items, reviews, interests, dismissed });
  }
}
