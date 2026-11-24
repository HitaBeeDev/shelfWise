import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { orderListResponseSchema, orderSchema, type Role } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { SIGN_IN } from "../src/modules/auth/contract-auth.guard.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

type ApiErrorBody = { message: string };

/**
 * ★ `GET /orders` and `GET /orders/:number` (CHECKLIST 14.4): a customer sees their own
 * orders only; one order is readable by its owner or an admin, 404 for anyone else.
 * Until Phase 10 sets `req.user`, a test middleware does.
 */
describe("GET /orders, /orders/:number (database)", () => {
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
    await prisma.genre.create({ data: { id: genreId, slug: `orders-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [i, id] of [alice, bob, admin].entries()) {
      await prisma.user.create({
        data: { id, email: `orders-${tag}-${i}@example.test`, name: "U" },
      });
    }
    for (const id of [book, gone]) {
      await prisma.product.create({
        data: {
          id,
          slug: `orders-${tag}-${id.slice(0, 4)}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Orders ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock: 5,
          coverId: 42,
        },
      });
    }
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

  /** An order for `userId` (null = guest), `minutesAgo` old, with the given lines. */
  const orderFor = async (
    userId: string | null,
    minutesAgo: number,
    lines: [productId: string, quantity: number][] = [[book, 1]],
    extra: { status?: "PENDING" | "PAID"; authorizedAt?: Date } = {},
  ) => {
    const number = nextNumber();
    await prisma.order.create({
      data: {
        number,
        userId,
        email,
        status: extra.status ?? "PENDING",
        authorizedAt: extra.authorizedAt ?? null,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {
          fullName: "A B",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
        createdAt: new Date(Date.now() - minutesAgo * 60_000),
        items: {
          create: lines.map(([productId, quantity]) => ({
            productId,
            title: `Orders ${tag}`,
            authorNames: "Test Author",
            format: "PAPERBACK" as const,
            isbn: "9780000000002", // valid check digit, like every real snapshot
            unitPriceCents: 1299,
            quantity,
            vatRateBps: 700,
          })),
        },
      },
    });
    return number;
  };

  it("needs a signed-in user", async () => {
    const number = await orderFor(alice, 1);
    const list = await api().get("/api/v1/orders").expect(401);
    // The route needs a user (contract): ContractAuthGuard answers before the service.
    expect((list.body as ApiErrorBody).message).toBe(SIGN_IN);
    await api().get(`/api/v1/orders/${number}`).expect(401);
  });

  it("★ lists only the user's own orders, newest first, counting copies", async () => {
    const older = await orderFor(alice, 60, [[book, 2]]);
    const newer = await orderFor(alice, 5, [
      [book, 1],
      [gone, 3],
    ]);
    await orderFor(bob, 1); // someone else's
    await orderFor(null, 1); // a guest order with the same email isn't hers either

    as(alice);
    const body = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders").expect(200)).body,
    );
    const mine = body.items.filter((o) => [older, newer].includes(o.number));
    expect(mine.map((o) => [o.number, o.itemCount])).toEqual([
      [newer, 4],
      [older, 2],
    ]);
    const all = await prisma.order.count({ where: { userId: alice } });
    expect(body.items).toHaveLength(all); // nothing of bob's or the guest's
    expect(body.pageInfo).toMatchObject({ page: 1, totalItems: all });
  });

  it("pages with the shared convention", async () => {
    const older = await orderFor(bob, 30);
    const newer = await orderFor(bob, 20);
    as(bob);
    const total = await prisma.order.count({ where: { userId: bob } });
    const first = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?limit=1").expect(200)).body,
    );
    const second = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?limit=1&page=2").expect(200)).body,
    );
    expect(first.pageInfo).toEqual({ page: 1, limit: 1, totalItems: total, totalPages: total });
    expect(first.items).toHaveLength(1);
    expect(second.items[0]!.number).not.toBe(first.items[0]!.number);
    // Every page together: each order exactly once, newest first.
    const pages = await Promise.all(
      Array.from({ length: total }, (_, i) =>
        api()
          .get(`/api/v1/orders?limit=1&page=${i + 1}`)
          .expect(200),
      ),
    );
    const numbers = pages.map((p) => orderListResponseSchema.parse(p.body).items[0]!.number);
    expect(new Set(numbers).size).toBe(total);
    expect(numbers.indexOf(newer)).toBeLessThan(numbers.indexOf(older));
    await api().get("/api/v1/orders?limit=500").expect(400);
  });

  it("★ shows the owner the full order, as the contract describes it", async () => {
    const authorizedAt = new Date(Date.now() - 4 * 60_000);
    const number = await orderFor(
      alice,
      5,
      [
        [book, 2],
        [gone, 1],
      ],
      { status: "PAID", authorizedAt },
    );
    await prisma.product.delete({ where: { id: gone } });

    as(alice);
    const order = orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);
    expect(order.number).toBe(number);
    expect(order.billingAddress).toBeNull(); // billed to the shipping address
    expect(order.totals).toEqual({
      subtotalCents: 1299,
      shippingCents: 395,
      shippingDiscountCents: 0,
      vatCents: 111,
      totalCents: 1694,
      giftCardCents: 0,
    });
    expect(
      order.items.map((i) => [i.productSlug, i.coverId, i.quantity, i.lineTotalCents]),
    ).toEqual([
      [`orders-${tag}-${book.slice(0, 4)}`, 42, 2, 2598],
      [null, null, 1, 1299], // deleted edition: snapshot kept, no link
    ]);
    expect(order.history.map((h) => h.status)).toEqual(["PENDING", "AUTHORIZED", "PAID"]);
    expect(order.history[1]!.at).toBe(authorizedAt.toISOString());
    expect(order.trackingNumber).toBeNull();
  });

  it("★ answers anyone else with the same 404 as a number that doesn't exist", async () => {
    const number = await orderFor(alice, 1);
    as(bob);
    const theirs = await api().get(`/api/v1/orders/${number}`).expect(404);
    const missing = await api().get("/api/v1/orders/SW-1999-999999x").expect(404);
    const unknown = await api().get(`/api/v1/orders/${nextNumber()}`).expect(404);
    for (const res of [theirs, missing, unknown]) {
      expect((res.body as ApiErrorBody).message).toBe("No order with that number.");
    }
  });

  it("lets an admin read any order by number", async () => {
    const number = await orderFor(alice, 1);
    as(admin, "ADMIN");
    const order = orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);
    expect(order.number).toBe(number);
  });

  it("leaves /orders/:number/status to its own route", async () => {
    const number = await orderFor(alice, 1);
    as(alice);
    const res = await api().get(`/api/v1/orders/${number}/status`).expect(200);
    expect(res.body).toEqual({ number, status: "PENDING", cancelReason: null });
  });
});
