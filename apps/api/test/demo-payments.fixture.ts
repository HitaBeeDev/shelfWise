import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { demoPaymentRequests } from "./demo-payment-requests.fixture.js";
import { seedTestData } from "./demo-payments-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `demo-pay-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const book = randomUUID();
  const giftCardIds: string[] = [];
  const carts: string[] = [];
  let signedIn = false;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: userId, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, userId, email, book });
  }, 60_000);

  beforeEach(() => {
    signedIn = false;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.giftCard.deleteMany({ where: { id: { in: giftCardIds } } });
      await prisma.cart.deleteMany({
        where: {
          OR: [{ userId }, { id: { in: carts } }, { items: { some: { productId: book } } }],
        },
      });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const { card, cartWith, checkout, confirm, orderRow, until, buyGiftCard } = demoPaymentRequests(
    api,
    () => prisma,
    () => signedIn,
    { book, email, carts, giftCardIds },
  );

  return {
    get app() {
      return app;
    },
    cartWith,
    checkout,
    confirm,
    card,
    orderRow,
    api,
    until,
    buyGiftCard,
    get prisma() {
      return prisma;
    },
    giftCardIds,
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    userId,
  };
}
