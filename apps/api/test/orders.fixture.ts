import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { type Role } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { orderPurchase } from "./order-purchase.fixture.js";
import { seedTestData } from "./orders-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `orders-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const gone = randomUUID(); // deleted after the order: the line keeps its snapshot
  const [alice, bob, admin] = [randomUUID(), randomUUID(), randomUUID()];
  let signedIn: { id: string; role: Role } | null = null;
  /** Unique, valid numbers (`SW-<year>-<6 digits>`) that can't collide with real ones. */
  let serial = Math.floor(Math.random() * 900_000);
  const nextNumber = () => `SW-1999-${String(++serial % 1_000_000).padStart(6, "0")}`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => signedIn));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, alice, bob, admin, book, gone });
  }, 60_000);

  afterEach(() => {
    signedIn = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: [book, gone] } } });
      await prisma.user.deleteMany({ where: { id: { in: [alice, bob, admin] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const as = (id: string, role: Role = "CUSTOMER") => {
    signedIn = { id, role };
  };

  const { orderFor } = orderPurchase(() => prisma, nextNumber, book, email, tag);

  return {
    orderFor,
    alice,
    api,
    book,
    gone,
    bob,
    as,
    get prisma() {
      return prisma;
    },
    tag,
    nextNumber,
    admin,
  };
}
