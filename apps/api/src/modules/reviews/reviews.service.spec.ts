import { pageQuerySchema } from "@shelfwise/shared";

import type { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { publicName, PURCHASED_STATUSES, ReviewsService } from "./reviews.service.js";

describe("publicName", () => {
  it.each([
    ["Anna Klein", "Anna K."],
    ["Anna Katharina klein", "Anna K."],
    ["  Cher  ", "Cher"],
  ])("%s → %s", (name, expected) => expect(publicName(name)).toBe(expected));
});

describe("reviews", () => {
  const review = {
    id: "r",
    rating: 4,
    body: "A lovely, quiet book.",
    verifiedPurchase: true,
    createdAt: new Date("2026-01-02T00:00:00.000Z"),
    user: { name: "Anna Klein" },
  };
  const tx = {
    $queryRaw: vi.fn(),
    orderItem: { findFirst: vi.fn() },
    review: { upsert: vi.fn(), aggregate: vi.fn() },
    product: { update: vi.fn() },
  };
  const prisma = {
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

  it("404s for unknown or inactive books", async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.list("x", pageQuerySchema.parse({}))).rejects.toMatchObject({
      status: 404,
    });
    await expect(service.upsert("x", "u", { rating: 5, body: "Ten chars!" })).rejects.toMatchObject(
      { status: 404 },
    );
    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: "x", isActive: true } }),
    );
  });

  it("lists newest first with public names and a star distribution", async () => {
    prisma.review.count.mockResolvedValue(3);
    prisma.review.findMany.mockResolvedValue([review]);
    prisma.review.groupBy.mockResolvedValue([
      { rating: 5, _count: { _all: 2 } },
      { rating: 2, _count: { _all: 1 } },
    ]);
    const result = await service.list("book", pageQuerySchema.parse({}));
    expect(result.items).toEqual([
      {
        id: "r",
        rating: 4,
        body: review.body,
        verifiedPurchase: true,
        authorName: "Anna K.",
        createdAt: "2026-01-02T00:00:00.000Z",
      },
    ]);
    expect(result.items[0]).not.toHaveProperty("user");
    expect(result.summary).toEqual({ ratingAvg: 4, ratingCount: 3, distribution: [0, 1, 0, 0, 2] });
    expect(prisma.review.findMany.mock.calls[0]![0]).toMatchObject({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
  });

  it("returns an empty summary for a book without reviews", async () => {
    prisma.review.count.mockResolvedValue(0);
    prisma.review.groupBy.mockResolvedValue([]);
    const result = await service.list("book", pageQuerySchema.parse({}));
    expect(result.summary).toEqual({ ratingAvg: 0, ratingCount: 0, distribution: [0, 0, 0, 0, 0] });
  });

  it.each([
    [{ id: "item" }, true],
    [null, false],
  ])("upserts with verifiedPurchase from paid orders (%j → %s)", async (item, verified) => {
    tx.orderItem.findFirst.mockResolvedValue(item);
    tx.review.upsert.mockResolvedValue({ ...review, verifiedPurchase: verified });
    tx.review.aggregate.mockResolvedValue({ _avg: { rating: 4.5 }, _count: { _all: 2 } });

    const result = await service.upsert("book", "u", { rating: 4, body: review.body });

    expect(tx.orderItem.findFirst.mock.calls[0]![0]).toMatchObject({
      where: { productId: "p", order: { userId: "u", status: { in: PURCHASED_STATUSES } } },
    });
    expect(tx.review.upsert.mock.calls[0]![0]).toMatchObject({
      where: { userId_productId: { userId: "u", productId: "p" } },
      create: {
        rating: 4,
        body: review.body,
        verifiedPurchase: verified,
        userId: "u",
        productId: "p",
      },
      update: { rating: 4, body: review.body, verifiedPurchase: verified },
    });
    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: "p" },
      data: { ratingAvg: 4.5, ratingCount: 2 },
      select: { id: true },
    });
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ verifiedPurchase: verified, authorName: "Anna K." });
    expect(cache.invalidate).toHaveBeenCalledWith(["book:book", "books"]);
  });

  it("never counts cancelled, expired, refunded or unpaid orders", () => {
    for (const s of ["PENDING", "AUTHORIZED", "CANCELLED", "EXPIRED", "REFUNDED"])
      expect(PURCHASED_STATUSES).not.toContain(s);
  });
});
