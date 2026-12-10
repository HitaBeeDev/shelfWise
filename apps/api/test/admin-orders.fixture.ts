import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { adminOrderData } from "./admin-order-data.fixture.js";
import { startAdminOrdersApp } from "./admin-orders-app.fixture.js";
import { seedTestData } from "./admin-orders-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `admin-orders-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  let admin = true;
  const stripe: string[] = [];
  let stripeDown = false;
  const emails: [string, string][] = [];

  beforeAll(async () => {
    app = await startAdminOrdersApp(
      () => stripeDown,
      stripe,
      emails,
      () => admin,
    );
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, book });
  }, 60_000);

  beforeEach(() => {
    admin = true;
    stripe.length = 0;
    stripeDown = false;
    emails.length = 0;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const patch = (id: string, body: object) =>
    api().patch(`/api/v1/admin/orders/${id}/status`).send(body);
  let serial = Math.floor(Math.random() * 900_000);

  /** An order for 2 copies of the book, in `status`, with its PaymentIntent. */
  const { orderIn } = adminOrderData(
    () => prisma,
    email,
    tag,
    book,
    () => ++serial,
  );

  const row = (id: string) =>
    prisma.order.findUniqueOrThrow({
      where: { id },
      select: { status: true, cancelReason: true, trackingNumber: true },
    });
  const stock = async () =>
    (await prisma.product.findUniqueOrThrow({ where: { id: book }, select: { stock: true } }))
      .stock;

  return {
    orderIn,
    get admin() {
      return admin;
    },
    set admin(value: typeof admin) {
      admin = value;
    },
    patch,
    row,
    emails,
    stripe,
    stock,
    get stripeDown() {
      return stripeDown;
    },
    set stripeDown(value: typeof stripeDown) {
      stripeDown = value;
    },
  };
}
