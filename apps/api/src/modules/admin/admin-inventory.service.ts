import { Injectable } from "@nestjs/common";
import type { InventoryRow, OrderStatus, PageQuery, Paginated } from "@shelfwise/shared";

import { findPage } from "../../common/pagination.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";

/** Orders whose copies are reserved but whose payment isn't captured yet. A read filter. */
const HOLDING_STOCK: OrderStatus[] = ["AUTHORIZED"];

/**
 * ★ `GET /admin/inventory`: every edition by stock, lowest first (what needs restocking
 * comes first). `lowStockOnly`: active editions at or below their alert threshold, the
 * same rule as the low-stock alert and the dashboard's count.
 *
 * `reserved`: copies held by AUTHORIZED orders whose payment isn't captured yet. They are
 * already taken off `stock` (reserved in the authorisation webhook); this shows how many
 * of the missing copies could still come back if a capture fails.
 */
@Injectable()
export class AdminInventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    query: PageQuery & { lowStockOnly: "true" | "false" },
  ): Promise<Paginated<InventoryRow>> {
    const where: Prisma.ProductWhereInput =
      query.lowStockOnly === "true"
        ? { isActive: true, stock: { lte: this.prisma.product.fields.lowStockThreshold } }
        : {};
    const page = await findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: (window) =>
        this.prisma.product.findMany({
          where,
          select: { ...summarySelect, isbn: true, lowStockThreshold: true },
          orderBy: [{ stock: "asc" }, { title: "asc" }, { id: "asc" }],
          ...window,
        }),
    });
    const reserved = await this.reserved(page.items.map((p) => p.id));
    return {
      items: page.items.map(({ isbn, lowStockThreshold, ...product }) => ({
        ...toSummary(product),
        isbn,
        lowStockThreshold,
        reserved: reserved.get(product.id) ?? 0,
      })),
      pageInfo: page.pageInfo,
    };
  }

  /** One edition's row, as the list shows it (the answer to a stock edit). */
  async row(id: string): Promise<InventoryRow> {
    const product = await this.prisma.product.findUniqueOrThrow({
      where: { id },
      select: { ...summarySelect, isbn: true, lowStockThreshold: true },
    });
    const reserved = await this.reserved([id]);
    const { isbn, lowStockThreshold, ...summary } = product;
    return { ...toSummary(summary), isbn, lowStockThreshold, reserved: reserved.get(id) ?? 0 };
  }

  /** Copies in AUTHORIZED orders, per edition (only the editions asked about). */
  private async reserved(productIds: string[]): Promise<Map<string, number>> {
    if (productIds.length === 0) return new Map();
    const rows = await this.prisma.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, order: { status: { in: HOLDING_STOCK } } },
      _sum: { quantity: true },
    });
    return new Map(rows.map((r) => [r.productId!, r._sum.quantity ?? 0]));
  }
}
