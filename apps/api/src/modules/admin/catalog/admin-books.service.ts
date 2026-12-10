import { Injectable, NotFoundException } from "@nestjs/common";
import type { AdminBook, PageQuery, UpdateStockInput } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { findPage } from "../../../common/pagination.js";
import { isUuid } from "../../../common/uuid.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { InventoryQueue } from "../../../queues/inventory.queue.js";
import { summarySelect, toSummary } from "../../products/product-summary.js";
import { adminBookSelect } from "./admin-book-select.js";
import { toAdminBook } from "./admin-book-view.js";
import { bookCacheTags } from "./book-cache-tags.js";

/**
 * The admin's book list and stock. Editions are never hard-deleted because orders point
 * at them.
 */
@Injectable()
export class AdminBooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
    private readonly inventory: InventoryQueue,
  ) {}

  /** Includes inactive editions; most recently changed first. */
  async listBooks(query: PageQuery & { q?: string; active: "true" | "false" | "all" }) {
    const where: Prisma.ProductWhereInput = {
      ...(query.active !== "all" && { isActive: query.active === "true" }),
      ...(query.q && {
        OR: [
          { title: { contains: query.q, mode: "insensitive" } },
          { authorNames: { contains: query.q, mode: "insensitive" } },
          { isbn: { contains: query.q.replace(/[\s-]/g, "") } },
        ],
      }),
    };
    const page = await findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: (window) =>
        this.prisma.product.findMany({
          where,
          select: { ...summarySelect, isbn: true, isActive: true, updatedAt: true },
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          ...window,
        }),
    });
    return {
      items: page.items.map(({ isbn, isActive, updatedAt, ...product }) => ({
        ...toSummary(product),
        isbn,
        isActive,
        updatedAt: updatedAt.toISOString(),
      })),
      pageInfo: page.pageInfo,
    };
  }
  async getBook(id: string): Promise<AdminBook> {
    const row = isUuid(id)
      ? await this.prisma.product.findUnique({ where: { id }, select: adminBookSelect })
      : null;
    if (!row) throw new NotFoundException("No book with that id.");
    return toAdminBook(row);
  }

  /**
   * `add` is an atomic increment, so a checkout taking a copy at the same moment is never
   * lost.
   */
  async updateStock(id: string, input: UpdateStockInput): Promise<void> {
    const data =
      input.mode === "add"
        ? { stock: { increment: input.quantity } }
        : input.mode === "set"
          ? { stock: input.stock }
          : { lowStockThreshold: input.lowStockThreshold };
    const { count } = isUuid(id)
      ? await this.prisma.product.updateMany({ where: { id }, data })
      : { count: 0 };
    if (count === 0) throw new NotFoundException("No book with that id.");
    await this.cache.invalidate(await bookCacheTags(this.prisma, id));
    await this.inventory.enqueueStockCheck([id]);
  }

  /** Soft delete: orders keep pointing at it. */
  async deactivateBook(id: string): Promise<void> {
    const { count } = isUuid(id)
      ? await this.prisma.product.updateMany({ where: { id }, data: { isActive: false } })
      : { count: 0 };
    if (count === 0) throw new NotFoundException("No book with that id.");
    await this.cache.invalidate(await bookCacheTags(this.prisma, id));
  }
}
