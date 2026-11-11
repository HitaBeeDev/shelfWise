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
import type { OrderStatus } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

/** Orders that count as a purchase: paid and not cancelled, expired or refunded. */
export const PURCHASED_STATUSES: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

/** "Anna Katharina Klein" → "Anna K."; a single name stays as it is. Never the email. */
export function publicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]! : "";
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
}

const reviewSelect = {
  id: true,
  rating: true,
  body: true,
  verifiedPurchase: true,
  createdAt: true,
  user: { select: { name: true } },
} as const;

function toReview(row: {
  id: string;
  rating: number;
  body: string;
  verifiedPurchase: boolean;
  createdAt: Date;
  user: { name: string };
}): Review {
  const { user, createdAt, ...review } = row;
  return { ...review, authorName: publicName(user.name), createdAt: createdAt.toISOString() };
}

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

  /** Newest first, with the star distribution over all of the book's reviews. */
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
    const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    for (const g of groups) distribution[g.rating - 1] = g._count._all;
    const ratingCount = distribution.reduce((a, b) => a + b, 0);
    const total = distribution.reduce((sum, n, i) => sum + n * (i + 1), 0);
    return {
      ...page,
      summary: {
        ratingAvg: ratingCount ? Math.round((total / ratingCount) * 10) / 10 : 0,
        ratingCount,
        distribution,
      },
    };
  }

  /**
   * Writes or replaces the user's review. `verifiedPurchase` comes from their orders,
   * never the request. The product row is locked while its rating is recomputed, so two
   * reviews at once can't leave Product.ratingAvg / ratingCount stale.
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
    // The rating shows on the book page and on every card (and sorts lists).
    await this.cache.invalidate([cacheTags.book(slug), cacheTags.books]);
    return review;
  }
}
