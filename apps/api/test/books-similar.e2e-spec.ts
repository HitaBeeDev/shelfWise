import { similarBooksResponseSchema } from "@shelfwise/shared";
import request from "supertest";

import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { SimilarBooksService } from "../src/modules/products/book-detail/similar-books.service.js";
import { setupBooks } from "./books.fixture.js";
import { similarBooksData } from "./similar-books.fixture.js";

describe("related editions", () => {
  const fixture = setupBooks((prisma) => clear(prisma));
  const { key } = fixture;
  const { productIds, clear } = similarBooksData(fixture);

  it("ranks by genre and shared tags, one buyable edition per other work", async () => {
    const response = await request(fixture.app.getHttpServer())
      .get(`/api/v1/books/${key}-sim-base/similar`)
      .expect(200);
    const { items } = similarBooksResponseSchema.parse(response.body);
    expect(items.map((p) => p.id)).toEqual([
      productIds.bestMatch,
      productIds.pairHigh,
      productIds.otherGenreOneTag,
    ]);
  });

  it("puts embedding neighbours first (above the floor), then fills by genre and tags", async () => {
    const model = fixture.app.get(EmbeddingService).model;
    /** Unit vector on private axis 340, tilted toward 341: real books stay far away. */
    const vec = (tilt: number) => {
      const v = Array.from({ length: 384 }, () => 0);
      v[340] = Math.cos(tilt);
      v[341] = Math.sin(tilt);
      return v;
    };
    const embedded = {
      base: vec(0),
      unrelated: vec(0.3), // 0.96: nearest, though it shares neither genre nor tags
      pairLow: vec(0.5), // 0.88: its work's only embedded edition
      otherGenreOneTag: vec(1.2), // 0.36: below the floor, comes back via tags
    };
    for (const [name, vector] of Object.entries(embedded)) {
      await upsertEmbedding(fixture.prisma, {
        productId: productIds[name as keyof typeof productIds],
        vector,
        model,
        contentHash: "0".repeat(64),
      });
    }
    try {
      // The service, not HTTP: the test above already cached this book's answer.
      const { items } = await fixture.app.get(SimilarBooksService).similar(`${key}-sim-base`);
      expect(items.map((p) => p.id)).toEqual([
        productIds.unrelated,
        productIds.pairLow,
        productIds.bestMatch,
        productIds.otherGenreOneTag,
      ]);
    } finally {
      await fixture.prisma.productEmbedding.deleteMany({
        where: {
          productId: {
            in: Object.keys(embedded).map((n) => productIds[n as keyof typeof productIds]),
          },
        },
      });
    }
  });

  it.each([`${key}-sim-inactive`, "missing-book"])("404s for %s", async (slug) => {
    await request(fixture.app.getHttpServer()).get(`/api/v1/books/${slug}/similar`).expect(404);
  });
});
