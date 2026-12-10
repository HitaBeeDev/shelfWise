import { Injectable } from "@nestjs/common";
import type { ShelfBook } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { PURCHASED_STATUSES } from "../../orders/purchased-statuses.js";

/** Orders are only read here, to say "bought here": buying isn't reading. */
@Injectable()
export class ShelfPurchases {
  constructor(private readonly prisma: PrismaService) {}

  /** Works with any edition in a paid order of the user, optionally just one work. */
  async boughtWorks(userId: string, workId?: string): Promise<Set<string>> {
    const rows = await this.prisma.product.findMany({
      where: {
        ...(workId && { workId }),
        orderItems: { some: { order: { userId, status: { in: PURCHASED_STATUSES } } } },
      },
      distinct: ["workId"],
      select: { workId: true },
    });
    return new Set(rows.map((r) => r.workId));
  }

  async purchasesOf(userId: string, workId: string): Promise<ShelfBook["purchases"]> {
    const items = await this.prisma.orderItem.findMany({
      where: {
        order: { userId, status: { in: PURCHASED_STATUSES } },
        product: { workId },
      },
      orderBy: [{ order: { createdAt: "desc" } }, { id: "asc" }],
      select: {
        productId: true,
        product: { select: { format: true } },
        order: { select: { number: true, createdAt: true } },
      },
    });
    return items.flatMap((i) =>
      i.productId && i.product
        ? [
            {
              orderNumber: i.order.number,
              orderedAt: i.order.createdAt.toISOString(),
              productId: i.productId,
              format: i.product.format,
            },
          ]
        : [],
    );
  }
}
