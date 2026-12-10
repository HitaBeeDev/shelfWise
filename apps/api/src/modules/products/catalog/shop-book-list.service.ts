import { Injectable } from "@nestjs/common";
import type { BookListQuery, Paginated, ProductSummary } from "@shelfwise/shared";

import { findPage } from "../../../common/pagination.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { summariesInOrder, summarySelect, toSummary } from "../product-summary.js";
import { isMemorySort } from "./catalog-sort.js";
import { catalogWhere, SQL_SORTS } from "./catalog-where.js";
import { memorySortedIds } from "./memory-sorted-ids.js";

/** The catalog from the shop's own books. */
@Injectable()
export class ShopBookList {
  constructor(private readonly prisma: PrismaService) {}

  page(query: BookListQuery): Promise<Paginated<ProductSummary>> {
    const where = catalogWhere(query);
    return findPage(query, {
      count: () => this.prisma.product.count({ where }),
      fetch: async (window) => {
        const sort = query.sort;
        if (!isMemorySort(sort)) {
          const rows = await this.prisma.product.findMany({
            where,
            select: summarySelect,
            orderBy: [SQL_SORTS[sort], { id: "asc" }],
            ...window,
          });
          return rows.map(toSummary);
        }
        const ids = (await memorySortedIds(this.prisma, where, sort)).slice(
          window.skip,
          window.skip + window.take,
        );
        return summariesInOrder(this.prisma, ids);
      },
    });
  }
}
