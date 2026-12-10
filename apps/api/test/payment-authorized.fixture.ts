import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { startAuthorizationApp } from "./payment-authorized-app.fixture.js";
import { clearTestData, seedTestData } from "./payment-authorized-data.fixture.js";
import { authorizedEvents } from "./payment-authorized-events.fixture.js";
import { checkoutGuest } from "./setup/payment-requests.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_authorized_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `authorized-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID(), c: randomUUID() };
  const captures: string[] = [];
  const invalidated: string[][] = [];
  const carts: string[] = [];
  const eventIds: string[] = [];

  const cancels: string[] = [];
  const emails: string[] = [];
  let cancelFails = false;
  beforeAll(async () => {
    app = await startAuthorizationApp(
      SECRET,
      () => cancelFails,
      cancels,
      captures,
      emails,
      invalidated,
    );
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, books });
  }, 60_000);

  beforeEach(async () => {
    captures.length = 0;
    invalidated.length = 0;
    cancels.length = 0;
    emails.length = 0;
    cancelFails = false;
    await prisma.product.updateMany({
      where: { id: { in: Object.values(books) } },
      data: { stock: 10, isActive: true },
    });
  });

  afterAll(async () => {
    if (prisma) await clearTestData(prisma, eventIds, email, carts, books, workId, genreId);
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  const order = checkoutGuest(api, email, carts);

  const { authorised, stock, status } = authorizedEvents(api, () => prisma, {
    eventIds,
    tag,
    secret: SECRET,
    books,
  });

  return {
    order,
    books,
    api,
    authorised,
    stock,
    status,
    get prisma() {
      return prisma;
    },
    captures,
    invalidated,
    tag,
    get app() {
      return app;
    },
    cancels,
    emails,
    set cancelFails(value: typeof cancelFails) {
      cancelFails = value;
    },
  };
}
