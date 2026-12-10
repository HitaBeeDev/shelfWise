import { Injectable, NotFoundException } from "@nestjs/common";
import {
  cacheTags,
  type CreateReviewInput,
  type PageQuery,
  type Review,
  type ReviewListResponse,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import { findPage } from "../../common/pagination.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { PURCHASED_STATUSES } from "../orders/purchased-statuses.js";
import { ratingSummary, reviewSelect, toReview } from "./review-view.js";

/** Reviews on a book page; a review from a buyer is marked as a verified purchase. */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheInvalidationService,
  ) {}

  private async activeProductId(slug: string): Promise<string> {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true },
    });
    if (!product) throw new NotFoundException("No book with that slug.");
    return product.id;
  }

  async list(slug: string, query: PageQuery): Promise<ReviewListResponse> {
    const productId = await this.activeProductId(slug);
    const where = { productId };
    const [page, groups] = await Promise.all([
      findPage(query, {
        count: () => this.prisma.review.count({ where }),
        fetch: async (window) =>
          (
            await this.prisma.review.findMany({
              where,
              select: reviewSelect,
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
              ...window,
            })
          ).map(toReview),
      }),
      this.prisma.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
    ]);
    return { ...page, summary: ratingSummary(groups) };
  }

  /**
   * The product row is locked while its rating is recomputed, so two reviews at once can't
   * leave the average stale.
   */
  async upsert(slug: string, userId: string, input: CreateReviewInput): Promise<Review> {
    const productId = await this.activeProductId(slug);
    const review = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM products WHERE id = ${productId}::uuid FOR UPDATE`;
      const bought = await tx.orderItem.findFirst({
        where: { productId, order: { userId, status: { in: PURCHASED_STATUSES } } },
        select: { id: true },
      });
      const data = { rating: input.rating, body: input.body, verifiedPurchase: bought !== null };
      const row = await tx.review.upsert({
        where: { userId_productId: { userId, productId } },
        create: { ...data, userId, productId },
        update: data,
        select: reviewSelect,
      });
      const stats = await tx.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await tx.product.update({
        where: { id: productId },
        data: { ratingAvg: stats._avg.rating ?? 0, ratingCount: stats._count._all },
        select: { id: true },
      });
      return toReview(row);
    });
    await this.cache.invalidate([cacheTags.book(slug), cacheTags.books]);
    return review;
  }
}
