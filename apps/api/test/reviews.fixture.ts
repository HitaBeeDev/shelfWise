import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { ReviewsService } from "../src/modules/reviews/reviews.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./reviews-data.fixture.js";

export function setup() {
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
    await seedTestData(prisma, { genreId, key, workId, productId, buyer, refunded, orderIds });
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

  return {
    get reviews() {
      return reviews;
    },
    key,
    buyer,
    refunded,
    get prisma() {
      return prisma;
    },
    productId,
    get app() {
      return app;
    },
  };
}
