import { PURCHASED_STATUSES } from "../orders/purchased-statuses.js";
import { review, reviewsHarness } from "./reviews.fixture.js";

describe("reviews: upsert", () => {
  const { tx, cache, service } = reviewsHarness();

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
