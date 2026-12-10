import { reviewListResponseSchema } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./reviews.fixture.js";

describe("book reviews (database) · verified purchases", () => {
  const fixture = setup();
  const { key, buyer, refunded, productId } = fixture;

  it("verifies real purchases, replaces a second review and keeps the rating in sync", async () => {
    await fixture.reviews.upsert(key, buyer, { rating: 2, body: "Not for me, sadly." });
    const replaced = await fixture.reviews.upsert(key, buyer, {
      rating: 5,
      body: "Grew on me a lot.",
    });
    const other = await fixture.reviews.upsert(key, refunded, {
      rating: 3,
      body: "Fine, returned it.",
    });
    expect(replaced).toMatchObject({ rating: 5, verifiedPurchase: true, authorName: "Anna K." });
    expect(other.verifiedPurchase).toBe(false);

    const product = await fixture.prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(product).toMatchObject({ ratingAvg: 4, ratingCount: 2 });

    const response = await request(fixture.app.getHttpServer())
      .get(`/api/v1/books/${key}/reviews`)
      .expect(200);
    const list = reviewListResponseSchema.parse(response.body);
    expect(list.items.map((r) => r.id)).toEqual([other.id, replaced.id]);
    expect(list.summary).toEqual({ ratingAvg: 4, ratingCount: 2, distribution: [0, 0, 1, 0, 1] });
    expect(JSON.stringify(response.body)).not.toContain("@example.com");
  });

  it("404s for an unknown book and 400s for a bad page", async () => {
    await request(fixture.app.getHttpServer())
      .get("/api/v1/books/missing-book/reviews")
      .expect(404);
    await request(fixture.app.getHttpServer())
      .get(`/api/v1/books/${key}/reviews?page=0`)
      .expect(400);
  });
});
