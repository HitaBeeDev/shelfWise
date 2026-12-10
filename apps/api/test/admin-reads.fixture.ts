import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { adminReadOrder } from "./admin-read-order.fixture.js";
import { seedTestData } from "./admin-reads-data.fixture.js";
import { testIsbn } from "./setup/isbn.js";
import { startApi } from "./setup/start-api.js";

export function setup(anchor = "2399-09-01T10:00:00Z") {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `admin-reads-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID(); // active, stock 2, alert at 5
  const oldBook = randomUUID(); // inactive, sold out
  const isbn = testIsbn();
  const customer = randomUUID();
  const quietCustomer = randomUUID();
  const admin = randomUUID();
  let role: "ADMIN" | "CUSTOMER" | null = "ADMIN";

  /** "Now" for the dashboard: 1 July 2399, 12:00 in Berlin (summer time). */
  const NOW = new Date(anchor);
  const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);
  const orders: Record<string, string> = {};

  const { order } = adminReadOrder(() => prisma, orders, email, isbn);

  beforeAll(async () => {
    app = await startApi(() => (role ? { id: role === "ADMIN" ? admin : customer, role } : null));
    prisma = app.get(PrismaService);

    await seedTestData(prisma, {
      genreId,
      tag,
      workId,
      book,
      isbn,
      oldBook,
      customer,
      quietCustomer,
      admin,
      order,
      hoursAgo,
      orders,
    });
  }, 60_000);

  afterEach(() => {
    role = "ADMIN";
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: [book, oldBook] } } });
      await prisma.user.deleteMany({ where: { id: { in: [customer, quietCustomer, admin] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const get = (route: string) => request(app.getHttpServer()).get(`/api/v1/admin/${route}`);

  return {
    set role(value: typeof role) {
      role = value;
    },
    get,
    get app() {
      return app;
    },
    NOW,
    book,
    oldBook,
    email,
    orders,
    hoursAgo,
    tag,
    isbn,
    customer,
    quietCustomer,
  };
}
