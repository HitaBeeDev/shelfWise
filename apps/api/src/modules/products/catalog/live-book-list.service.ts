import { Injectable } from "@nestjs/common";
import type { BookListQuery, BookListResponse } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import type { ProviderBook } from "../../open-library/book-provider.js";
import { LiveCatalogService } from "../../open-library/live-catalog.service.js";
import { OpenLibraryProvider } from "../../open-library/open-library.provider.js";
import { summariesInOrder } from "../product-summary.js";
import { type LivePlan, MAX_LIVE_PAGES } from "./live-list.js";

/** One catalog page from Open Library, each book saved as a shop book first (D11). */
@Injectable()
export class LiveBookList {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveCatalogService,
    private readonly provider: OpenLibraryProvider,
  ) {}

  async page(query: BookListQuery, plan: LivePlan): Promise<BookListResponse> {
    let books: ProviderBook[];
    let matchingWorks: number | null;
    let availablePages: number;
    if (plan.kind === "mix") {
      const mix = await this.provider.discover(plan.base, plan.page, plan.perShelf);
      books = mix.books.slice(0, query.limit);
      matchingWorks = null;
      availablePages = Math.min(...mix.shelfTotals.map((t) => Math.ceil(t / plan.perShelf)));
    } else {
      const page = await this.provider.search(plan.query);
      books = page.books;
      matchingWorks = page.total;
      availablePages = Math.ceil(page.total / query.limit);
    }
    const totalPages = Math.min(availablePages, MAX_LIVE_PAGES);
    const browsableWorks = Math.min(totalPages * query.limit, matchingWorks ?? Infinity);
    const ids = (await this.live.save(books)).filter((id): id is string => id !== null);
    return {
      items: await summariesInOrder(this.prisma, ids, { isActive: true, stock: { gt: 0 } }),
      pageInfo: { page: query.page, limit: query.limit, totalItems: browsableWorks, totalPages },
      catalog: { source: "open-library", matchingWorks, browsableWorks },
    };
  }
}
