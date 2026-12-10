import type { Mock } from "vitest";

import type { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { ReviewsService } from "./reviews.service.js";

export const review = {
  id: "r",
  rating: 4,
  body: "A lovely, quiet book.",
  verifiedPurchase: true,
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
  user: { name: "Anna Klein" },
};

export interface ReviewsHarness {
  tx: {
    $queryRaw: Mock;
    orderItem: { findFirst: Mock };
    review: { upsert: Mock; aggregate: Mock };
    product: { update: Mock };
  };
  prisma: {
    product: { findFirst: Mock };
    review: { count: Mock; findMany: Mock; groupBy: Mock };
    $transaction: Mock;
  };
  cache: { invalidate: Mock };
  service: ReviewsService;
}

/** ReviewsService over mocked storage; book "p" exists unless a test says otherwise. */
export function reviewsHarness(): ReviewsHarness {
  const tx: ReviewsHarness["tx"] = {
    $queryRaw: vi.fn(),
    orderItem: { findFirst: vi.fn() },
    review: { upsert: vi.fn(), aggregate: vi.fn() },
    product: { update: vi.fn() },
  };
  const prisma: ReviewsHarness["prisma"] = {
    product: { findFirst: vi.fn() },
    review: { count: vi.fn(), findMany: vi.fn(), groupBy: vi.fn() },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const cache = { invalidate: vi.fn() };
  const service = new ReviewsService(
    prisma as unknown as PrismaService,
    cache as unknown as CacheInvalidationService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.product.findFirst.mockResolvedValue({ id: "p" });
  });

  return { tx, prisma, cache, service };
}
