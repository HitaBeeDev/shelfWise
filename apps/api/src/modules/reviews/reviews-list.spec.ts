import { pageQuerySchema } from "@shelfwise/shared";

import { review, reviewsHarness } from "./reviews.fixture.js";

describe("reviews: list", () => {
  const { prisma, service } = reviewsHarness();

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
});
