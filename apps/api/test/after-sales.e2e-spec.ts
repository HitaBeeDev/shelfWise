import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  buyAgainResultSchema,
  checkoutResponseSchema,
  orderListResponseSchema,
  orderSchema,
  returnSchema,
  supportRequestListSchema,
  supportRequestSchema,
  trackingSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { CarrierService } from "../src/modules/orders/after-sales/carrier.service.js";
import { ReturnsService } from "../src/modules/orders/after-sales/returns.service.js";
import { SupportService } from "../src/modules/orders/after-sales/support.service.js";
import { OrderActionsService } from "../src/modules/orders/order-actions.service.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ After the order (CHECKLIST 25.9) end to end, with the demo payment provider and the
 * simulated carrier: cancel a line, change the address, split shipment, tracking and
 * delivery, a return with label and partial refund, history filters, buy again, support.
 */
describe("after-sales (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `after-sales-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID() };
  let signedIn = true;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: userId, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `after-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({ data: { id: userId, email, name: "After Sales" } });
    for (const [key, price] of [
      ["a", 1400],
      ["b", 900],
    ] as const) {
      await prisma.product.create({
        data: {
          id: books[key],
          slug: `after-${tag}-${key}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `After ${key.toUpperCase()} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: price,
          stock: 20,
        },
      });
    }
  }, 60_000);

  beforeEach(() => {
    signedIn = true;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.supportRequest.deleteMany({ where: { email } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({ where: { userId } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };
  const stock = async (id: string) =>
    (await prisma.product.findUniqueOrThrow({ where: { id }, select: { stock: true } })).stock;
  const until = async (check: () => Promise<boolean>) => {
    for (let i = 0; i < 50; i++) {
      if (await check()) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("timed out");
  };

  /** A paid-for (AUTHORIZED) order with 1 × A and 2 × B. */
  const authorizedOrder = async () => {
    await api().post("/api/v1/cart/items").send({ productId: books.a, quantity: 1 }).expect(200);
    await api().post("/api/v1/cart/items").send({ productId: books.b, quantity: 2 }).expect(200);
    const order = checkoutResponseSchema.parse(
      (
        await api()
          .post("/api/v1/checkout")
          .send({ email, shippingAddress: address, shippingMethod: "STANDARD" })
          .expect(201)
      ).body,
    );
    await api()
      .post("/api/v1/payments/demo/confirm")
      .send({
        clientSecret: order.clientSecret,
        payment: {
          method: "card",
          card: {
            number: "4242424242424242",
            expMonth: 12,
            expYear: 2030,
            cvc: "123",
            holder: "E",
          },
        },
      })
      .expect(200);
    return order;
  };
  const getOrder = async (number: string) =>
    orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);

  it("★ cancels one line before capture: totals recomputed, copies back, less captured", async () => {
    const order = await authorizedOrder();
    const before = { a: await stock(books.a), b: await stock(books.b) };
    const full = await getOrder(order.orderNumber);
    const lineB = full.items.find((i) => i.productId === books.b)!;

    const after = orderSchema.parse(
      (
        await api()
          .post(`/api/v1/orders/${order.orderNumber}/cancel`)
          .send({ itemId: lineB.id })
          .expect(200)
      ).body,
    );
    expect(after.items.map((i) => i.productId)).toEqual([books.a]);
    expect(after.cancelledLines).toMatchObject([{ quantity: 2, lineTotalCents: 1800 }]);
    // €14 + €3.95 shipping (under €25 now): the one money rule.
    expect(after.totals).toMatchObject({
      subtotalCents: 1400,
      shippingCents: 395,
      totalCents: 1795,
    });
    expect(await stock(books.b)).toBe(before.b + 2);
    expect(await stock(books.a)).toBe(before.a);

    // Address can change, method can't (authorised).
    const moved = { ...address, line1: "Neue Straße 2" };
    await api()
      .patch(`/api/v1/orders/${order.orderNumber}/delivery`)
      .send({ shippingAddress: moved, shippingMethod: "EXPRESS" })
      .expect(409);
    const changed = orderSchema.parse(
      (
        await api()
          .patch(`/api/v1/orders/${order.orderNumber}/delivery`)
          .send({ shippingAddress: moved, deliveryNote: "Hinterhof" })
          .expect(200)
      ).body,
    );
    expect(changed.shippingAddress.line1).toBe("Neue Straße 2");

    // Captured for the new total, then no more cancelling.
    expect(await app.get(PaymentJobs).capture(order.orderId)).toBe("captured");
    await until(async () => (await getOrder(order.orderNumber)).status === "PAID");
    await api().post(`/api/v1/orders/${order.orderNumber}/cancel`).send({}).expect(409);
  });

  it("★ split shipment → simulated carrier delivers → return with label and partial refund", async () => {
    const order = await authorizedOrder();
    await app.get(PaymentJobs).capture(order.orderId);
    await until(async () => (await getOrder(order.orderNumber)).status === "PAID");
    const actions = app.get(OrderActionsService);
    await actions.apply(order.orderId, { action: "FULFIL" });
    const lines = (await getOrder(order.orderNumber)).items;
    const lineA = lines.find((i) => i.productId === books.a)!;
    const lineB = lines.find((i) => i.productId === books.b)!;

    await actions.apply(order.orderId, {
      action: "SHIP",
      trackingNumber: `DEMO${tag}A`,
      itemIds: [lineA.id],
    });
    let view = await getOrder(order.orderNumber);
    expect(view.status).toBe("FULFILLED"); // part shipped
    expect(view.shipments).toHaveLength(1);
    await actions.apply(order.orderId, { action: "SHIP", trackingNumber: `DEMO${tag}B` });
    view = await getOrder(order.orderNumber);
    expect(view.status).toBe("SHIPPED");
    expect(view.shipments.map((s) => s.items)).toEqual([
      [{ title: lineA.title, quantity: 1 }],
      [{ title: lineB.title, quantity: 2 }],
    ]);

    // Public tracking, no personal data.
    signedIn = false;
    const tracking = trackingSchema.parse(
      (await api().get(`/api/v1/tracking/DEMO${tag}A`).expect(200)).body,
    );
    expect(tracking.events[0]?.kind).toBe("LABEL_CREATED");
    expect(JSON.stringify(tracking)).not.toContain("Erika");
    signedIn = true;

    // Not delivered: no withdrawal yet.
    await api()
      .post(`/api/v1/orders/${order.orderNumber}/returns`)
      .send({
        items: [{ itemId: lineB.id, quantity: 1 }],
        reason: "WITHDRAWAL",
        resolution: "REFUND",
      })
      .expect(409);

    // A week later (carrier time), every parcel is delivered: the order is DELIVERED.
    const run = await app.get(CarrierService).sync(new Date(Date.now() + 7 * 86_400_000));
    expect(run.delivered).toBe(1);
    expect((await getOrder(order.orderNumber)).status).toBe("DELIVERED");
    expect(
      await prisma.shipmentEvent.count({ where: { shipment: { orderId: order.orderId } } }),
    ).toBeGreaterThan(5);

    // Return 1 of 2 × B.
    const ret = returnSchema.parse(
      (
        await api()
          .post(`/api/v1/orders/${order.orderNumber}/returns`)
          .send({
            items: [{ itemId: lineB.id, quantity: 1 }],
            reason: "WITHDRAWAL",
            resolution: "REFUND",
            description: "Doppelt geschenkt bekommen",
          })
          .expect(201)
      ).body,
    );
    expect(ret).toMatchObject({ status: "APPROVED", refundCents: 900, needsLabel: true });
    await api()
      .post(`/api/v1/orders/${order.orderNumber}/returns`)
      .send({
        items: [{ itemId: lineB.id, quantity: 2 }],
        reason: "WITHDRAWAL",
        resolution: "REFUND",
      })
      .expect(409); // only 1 left to return
    const label = await api()
      .get(`/api/v1/orders/${order.orderNumber}/returns/${ret.id}/label`)
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect((label.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");

    const stockB = await stock(books.b);
    const returns = app.get(ReturnsService);
    await returns.adminUpdate(ret.id, "RECEIVED");
    expect(await stock(books.b)).toBe(stockB + 1);
    const refunded = await returns.adminUpdate(ret.id, "REFUND_STARTED");
    expect(refunded.status).toBe("REFUNDED");
    expect(refunded.history.map((h) => h.status)).toEqual([
      "REQUESTED",
      "APPROVED",
      "RECEIVED",
      "REFUND_STARTED",
      "REFUNDED",
    ]);
    // A partial refund leaves the order as it is (the demo charge.refunded is processed).
    await new Promise((r) => setTimeout(r, 300));
    expect((await getOrder(order.orderNumber)).status).toBe("DELIVERED");
  });

  it("filters my orders by title, number and status, and buys again", async () => {
    const all = orderListResponseSchema.parse((await api().get("/api/v1/orders").expect(200)).body);
    expect(all.items.length).toBeGreaterThanOrEqual(2);
    const byTitle = orderListResponseSchema.parse(
      (
        await api()
          .get(`/api/v1/orders?q=${encodeURIComponent(`after b ${tag}`)}`)
          .expect(200)
      ).body,
    );
    expect(byTitle.items.length).toBeGreaterThanOrEqual(1);
    const byNumber = orderListResponseSchema.parse(
      (await api().get(`/api/v1/orders?q=${all.items[0]!.number}`).expect(200)).body,
    );
    expect(byNumber.items.map((o) => o.number)).toEqual([all.items[0]!.number]);
    const delivered = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?status=DELIVERED").expect(200)).body,
    );
    expect(delivered.items.every((o) => o.status === "DELIVERED")).toBe(true);
    const future = orderListResponseSchema.parse(
      (await api().get("/api/v1/orders?from=2099-01-01").expect(200)).body,
    );
    expect(future.items).toEqual([]);

    const again = buyAgainResultSchema.parse(
      (await api().post(`/api/v1/orders/${delivered.items[0]!.number}/buy-again`).expect(200)).body,
    );
    expect(again.added.length).toBeGreaterThan(0);
  });

  it("takes support requests from guests and users, linked only to the user's own order", async () => {
    const mine = orderListResponseSchema.parse((await api().get("/api/v1/orders").expect(200)).body)
      .items[0]!.number;
    const created = supportRequestSchema.parse(
      (
        await api()
          .post("/api/v1/support/requests")
          .send({ topic: "DAMAGED", orderNumber: mine, message: "The cover arrived torn." })
          .expect(201)
      ).body,
    );
    expect(created.orderNumber).toBe(mine);

    signedIn = false;
    const guest = supportRequestSchema.parse(
      (
        await api()
          .post("/api/v1/support/requests")
          .send({
            topic: "ORDER_QUESTION",
            email,
            orderNumber: mine,
            message: "Where is my parcel?",
          })
          .expect(201)
      ).body,
    );
    expect(guest.orderNumber).toBeNull(); // a guest can't attach someone's order
    await api()
      .post("/api/v1/support/requests")
      .send({ topic: "OTHER", message: "No email given here" })
      .expect(400);
    signedIn = true;

    await app.get(SupportService).answer(created.id, "We're sending a new copy.", true);
    const list = supportRequestListSchema.parse(
      (await api().get("/api/v1/support/requests").expect(200)).body,
    );
    expect(list.requests[0]).toMatchObject({
      status: "CLOSED",
      answer: "We're sending a new copy.",
    });
  });
});
