import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./cart-saved-data.fixture.js";
import { savedCartRequests } from "./saved-cart-requests.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID(), randomUUID()];
  const userId = randomUUID();
  const email = `saved-${tag}@example.test`;
  const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
  const carts: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workIds, userId, email, a, b, c });
  }, 60_000);

  afterEach(async () => {
    signedIn = null;
    await prisma.product.updateMany({
      where: { id: { in: [a, b, c] } },
      data: { stock: 5, priceCents: 1000 },
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({ where: { OR: [{ id: { in: carts } }, { userId }] } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.product.deleteMany({ where: { id: { in: [a, b, c] } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const { guestWith, cart, lineId, patch } = savedCartRequests(api, carts);

  return {
    guestWith,
    a,
    b,
    patch,
    get prisma() {
      return prisma;
    },
    cart,
    api,
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    userId,
    lineId,
    c,
    email,
    get app() {
      return app;
    },
  };
}
