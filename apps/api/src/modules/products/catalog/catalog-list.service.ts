import { Injectable, Logger } from "@nestjs/common";
import type { BookListQuery, BookListResponse } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { LiveCatalogService } from "../../open-library/live-catalog.service.js";
import { isOpenLibraryOutage } from "../../open-library/open-library-errors.js";
import { withShelf } from "./catalog-where.js";
import { LiveBookList } from "./live-book-list.service.js";
import { livePlanFor } from "./live-list.js";
import { ShopBookList } from "./shop-book-list.service.js";

/**
 * Live from Open Library when it can answer as asked (D11); otherwise, or when it's down,
 * the shop's own books answer.
 */
@Injectable()
export class CatalogListService {
  private readonly log = new Logger("ProductsService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveCatalogService,
    private readonly liveList: LiveBookList,
    private readonly shopList: ShopBookList,
  ) {}

  async list(query: BookListQuery): Promise<BookListResponse> {
    if (!this.live.enabled) return this.fromShop(query, "live-off");
    const author = query.author
      ? await this.prisma.author.findUnique({
          where: { slug: query.author },
          select: { name: true },
        })
      : null;
    const plan = livePlanFor(query, author?.name);
    if (!plan) return this.fromShop(query, "shop-data");
    try {
      return await this.liveList.page(query, plan);
    } catch (error) {
      if (isOpenLibraryOutage(error)) {
        this.log.warn(`Catalog from the shop's own books: ${error.message}`);
        return this.fromShop(query, "unavailable");
      }
      throw error;
    }
  }

  private async fromShop(
    query: BookListQuery,
    reason: "shop-data" | "unavailable" | "live-off",
  ): Promise<BookListResponse> {
    const page = await this.shopList.page(withShelf(query));
    return { ...page, catalog: { source: "shop", reason } };
  }
}
