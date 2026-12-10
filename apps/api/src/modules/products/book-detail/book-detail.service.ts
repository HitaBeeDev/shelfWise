import { Injectable, NotFoundException } from "@nestjs/common";
import { type BookDetail, cacheTags } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { LiveBookEnricher } from "../../open-library/live-catalog/live-book-enricher.service.js";
import { toBookDetail } from "./book-detail.js";
import { bookDetailSelect } from "./book-detail-select.js";

@Injectable()
export class BookDetailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveBookEnricher,
    private readonly cache: CacheInvalidationService,
  ) {}

  async get(slug: string): Promise<BookDetail> {
    await this.enrichLiveBook(slug);
    const row = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: bookDetailSelect,
    });
    if (!row) throw new NotFoundException("No book with that slug.");
    return toBookDetail(row);
  }

  /** A live book gets its description and other editions the first time its page opens. */
  private async enrichLiveBook(slug: string): Promise<void> {
    if (!this.live.enabled) return;
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, workId: true },
    });
    if (book && (await this.live.enrich(book.id))) {
      await this.cache.invalidate([cacheTags.work(book.workId)]);
    }
  }
}
