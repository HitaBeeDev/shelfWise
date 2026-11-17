import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { reviewListResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { ReviewsService } from "../src/modules/reviews/reviews.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Reviews on isolated fixtures: verified purchase from real orders, rating kept in sync. */
describe("book reviews (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let reviews: ReviewsService;
  const key = `review-test-${randomUUID()}`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const productId = randomUUID();
  const buyer = randomUUID();
  const refunded = randomUUID();
  const orderIds = [randomUUID(), randomUUID()];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    reviews = app.get(ReviewsService);
    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "Test Work" } });
    const isbn = testIsbn();
    await prisma.product.create({
      data: {
        id: productId,
        slug: key,
        isbn,
        workId,
        genreId,
        title: "Reviewed",
        description: "Private review fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 1,
      },
    });
    for (const [i, [userId, name, status]] of (
      [
        [buyer, "Anna Klein", "DELIVERED"],
        [refunded, "Ben Ott", "REFUNDED"],
      ] as const
    ).entries()) {
      await prisma.user.create({ data: { id: userId, email: `${key}-${i}@example.com`, name } });
      await prisma.order.create({
        data: {
          id: orderIds[i],
          number: `${key}-${i}`,
          userId,
          email: `${key}-${i}@example.com`,
          status,
          subtotalCents: 1000,
          shippingCents: 0,
          vatCents: 65,
          totalCents: 1000,
          shippingAddress: {},
          items: {
            create: {
              productId,
              title: "Reviewed",
              authorNames: "",
              format: "PAPERBACK",
              isbn,
              unitPriceCents: 1000,
              quantity: 1,
              vatRateBps: 700,
            },
          },
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
      await prisma.user.deleteMany({ where: { id: { in: [buyer, refunded] } } });
      await prisma.product.deleteMany({ where: { id: productId } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("verifies real purchases, replaces a second review and keeps the rating in sync", async () => {
    await reviews.upsert(key, buyer, { rating: 2, body: "Not for me, sadly." });
    const replaced = await reviews.upsert(key, buyer, { rating: 5, body: "Grew on me a lot." });
    const other = await reviews.upsert(key, refunded, { rating: 3, body: "Fine, returned it." });
    expect(replaced).toMatchObject({ rating: 5, verifiedPurchase: true, authorName: "Anna K." });
    expect(other.verifiedPurchase).toBe(false);

    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(product).toMatchObject({ ratingAvg: 4, ratingCount: 2 });

    const response = await request(app.getHttpServer())
      .get(`/api/v1/books/${key}/reviews`)
      .expect(200);
    const list = reviewListResponseSchema.parse(response.body);
    expect(list.items.map((r) => r.id)).toEqual([other.id, replaced.id]);
    expect(list.summary).toEqual({ ratingAvg: 4, ratingCount: 2, distribution: [0, 0, 1, 0, 1] });
    expect(JSON.stringify(response.body)).not.toContain("@example.com");
  });

  it("404s for an unknown book and 400s for a bad page", async () => {
    await request(app.getHttpServer()).get("/api/v1/books/missing-book/reviews").expect(404);
    await request(app.getHttpServer()).get(`/api/v1/books/${key}/reviews?page=0`).expect(400);
  });
});
