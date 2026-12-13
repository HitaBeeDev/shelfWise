import { BESTSELLER_WINDOW_DAYS } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import { PURCHASED_STATUSES } from "../../orders/purchased-statuses.js";
import { type MemorySort, sortIds } from "./catalog-sort.js";

/** Every matching id in the order of a sort SQL can't express (author, title, bestselling). */
export async function memorySortedIds(
  db: Pick<PrismaService, "product" | "orderItem">,
  where: Prisma.ProductWhereInput,
  sort: MemorySort,
  now = new Date(),
): Promise<string[]> {
  const rows = await db.product.findMany({
    where,
    select: {
      id: true,
      title: true,
      ratingCount: true,
      authors: {
        where: { role: "AUTHOR" },
        orderBy: { position: "asc" },
        take: 1,
        select: { author: { select: { name: true } } },
      },
    },
  });
  const sold = new Map<string, number>();
  if (sort === "bestselling" && rows.length > 0) {
    const since = new Date(now.getTime() - BESTSELLER_WINDOW_DAYS * 86_400_000);
    const sums = await db.orderItem.groupBy({
      by: ["productId"],
      where: {
        productId: { in: rows.map((row) => row.id) },
        order: { isDemo: false, status: { in: PURCHASED_STATUSES }, createdAt: { gte: since } },
      },
      _sum: { quantity: true },
    });
    for (const sum of sums) {
      if (sum.productId) sold.set(sum.productId, sum._sum.quantity ?? 0);
    }
  }
  return sortIds(
    rows.map((row) => ({
      id: row.id,
      title: row.title,
      ratingCount: row.ratingCount,
      firstAuthor: row.authors[0]?.author.name ?? null,
      sold: sold.get(row.id) ?? 0,
    })),
    sort,
  );
}
