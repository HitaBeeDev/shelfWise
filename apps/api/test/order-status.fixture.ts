import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { startOrderStatusApp } from "./order-status-app.fixture.js";
import { seedTestData } from "./order-status-data.fixture.js";
import { orderStatusRequests } from "./order-status-requests.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `status-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const users = [randomUUID(), randomUUID()];
  const carts: string[] = [];
  let signedInUser: string | null = null;
  const SECRET = "whsec_status_e2e";
  const eventIds: string[] = [];

  beforeAll(async () => {
    app = await startOrderStatusApp(SECRET, () => signedInUser);
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, users, book });
  }, 60_000);

  afterEach(() => {
    signedInUser = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({
        where: { OR: [{ id: { in: carts } }, { userId: { in: users } }] },
      });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const { checkout, statusOf, webhook } = orderStatusRequests(api, () => signedInUser, {
    carts,
    book,
    email,
    tag,
    eventIds,
    secret: SECRET,
  });

  return {
    checkout,
    statusOf,
    get prisma() {
      return prisma;
    },
    webhook,
    api,
    carts,
    get signedInUser() {
      return signedInUser;
    },
    set signedInUser(value: typeof signedInUser) {
      signedInUser = value;
    },
    users,
  };
}
