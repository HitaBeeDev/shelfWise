import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { checkoutResponseSchema } from "@shelfwise/shared";
import Stripe from "stripe";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { type AppConfig, loadConfig } from "../src/config/config.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";

/**
 * ★ The card is authorised (CHECKLIST 14.2): signed `payment_intent.amount_capturable_updated`
 * → stock reserved all or nothing, order AUTHORIZED, bought books out of the cart, capture
 * queued. Real HTTP for cart, checkout and webhook; Stripe, the queue and the page cache
 * are recorders.
 */
describe("payment authorised (database)", () => {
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
  const gateway = {
    authorize: (req: AuthorizationRequest) =>
      Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "secret_x" }),
    cancelAuthorization: (paymentIntentId: string) => {
      if (cancelFails) return Promise.reject(new Error("Stripe unreachable"));
      cancels.push(paymentIntentId);
      return Promise.resolve();
    },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .overrideProvider(StripeWebhookVerifier)
      .useValue(
        new StripeWebhookVerifier({
          env: { STRIPE_WEBHOOK_SECRET: SECRET },
        } as unknown as AppConfig),
      )
      .overrideProvider(PaymentsQueue)
      .useValue({
        enqueueCapture: (orderId: string) => (captures.push(orderId), Promise.resolve()),
      })
      .overrideProvider(EmailQueue)
      .useValue({
        enqueue: (name: string, orderId: string) => (
          emails.push(`${name}:${orderId}`),
          Promise.resolve()
        ),
      })
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      })
      .compile();
    app = module.createNestApplication({ rawBody: true });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `authorized-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [name, id] of Object.entries(books)) {
      await prisma.product.create({
        data: {
          id,
          slug: `authorized-${tag}-${name}`,
          isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
          workId,
          genreId,
          title: `Authorized ${name} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock: 10,
        },
      });
    }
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
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({ where: { id: { in: carts } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  /** A guest cart with these books, checked out: the PENDING order and the guest's cookie. */
  const order = async (lines: [string, number][]) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = String(res.headers["set-cookie"]).split(";")[0]!;
    for (const [productId, quantity] of lines) {
      await api()
        .post("/api/v1/cart/items")
        .set("Cookie", cookie)
        .send({ productId, quantity })
        .expect(200);
    }
    const checkout = await api()
      .post("/api/v1/checkout")
      .set("Cookie", cookie)
      .send({
        email,
        shippingMethod: "STANDARD",
        shippingAddress: { fullName: "E M", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
      })
      .expect(201);
    const body = checkoutResponseSchema.parse(checkout.body);
    return { orderId: body.orderId, total: body.totals.totalCents, cookie };
  };

  /** Stripe's "authorised" event for an order, signed, posted to the webhook. */
  const authorised = (
    orderId: string,
    amount: number,
    opts: { eventId?: string; paymentIntent?: string } = {},
  ) => {
    const id = opts.eventId ?? `evt_auth_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    const payload = JSON.stringify({
      id,
      object: "event",
      type: "payment_intent.amount_capturable_updated",
      data: {
        object: {
          id: opts.paymentIntent ?? `pi_${orderId}`,
          object: "payment_intent",
          status: "requires_capture",
          currency: "eur",
          amount,
          amount_capturable: amount,
          metadata: { orderId },
        },
      },
    });
    return api()
      .post("/api/v1/payments/webhook")
      .set("Content-Type", "application/json")
      .set(
        "Stripe-Signature",
        Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET }),
      )
      .send(payload);
  };
  const stock = async () =>
    Object.fromEntries(
      (
        await prisma.product.findMany({
          where: { id: { in: Object.values(books) } },
          select: { id: true, stock: true },
        })
      ).map((p) => [p.id, p.stock]),
    );
  const status = async (orderId: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status;

  it("reserves the stock, authorises the order, empties the bought books from the cart, queues the capture", async () => {
    const { orderId, total, cookie } = await order([
      [books.a, 2],
      [books.b, 1],
    ]);
    // Meanwhile, in another tab: one more book.
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: books.c })
      .expect(200);

    const before = Date.now();
    await authorised(orderId, total).expect(204);

    expect(await stock()).toEqual({ [books.a]: 8, [books.b]: 9, [books.c]: 10 });
    expect(await status(orderId)).toBe("AUTHORIZED");
    // The capture watch counts the ~7-day authorisation from here.
    const { authorizedAt } = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { authorizedAt: true },
    });
    expect(authorizedAt!.getTime()).toBeGreaterThanOrEqual(before - 1000);
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect(
      (cart.body as { items: { product: { id: string } }[] }).items.map((i) => i.product.id),
    ).toEqual([books.c]);
    expect(captures).toEqual([orderId]);
    expect(invalidated).toEqual([
      expect.arrayContaining(["books", `book:authorized-${tag}-a`, `book:authorized-${tag}-b`]),
    ]);
  });

  it("★ the admin feed hears every webhook status change, after the commit, once", async () => {
    const published: { name: string; to?: string; dbStatus: string }[] = [];
    const events = app.get(AdminEvents);
    const real = events.publish.bind(events);
    const publish = vi.spyOn(events, "publish").mockImplementation(async (e) => {
      if (e.name === "order.status_changed") {
        published.push({
          name: e.name,
          to: e.payload.to,
          dbStatus: await status(e.payload.orderId),
        });
      }
      return real(e); // still the real publish (schema check included)
    });
    try {
      const ok = await order([[books.a, 1]]);
      const eventId = `evt_auth_${tag}_feed`;
      await authorised(ok.orderId, ok.total, { eventId }).expect(204);
      await authorised(ok.orderId, ok.total, { eventId }).expect(204); // redelivered

      const short = await order([[books.b, 3]]);
      await prisma.product.update({ where: { id: books.b }, data: { stock: 2 } });
      await authorised(short.orderId, short.total).expect(204);

      expect(published).toEqual([
        { name: "order.status_changed", to: "AUTHORIZED", dbStatus: "AUTHORIZED" },
        { name: "order.status_changed", to: "CANCELLED", dbStatus: "CANCELLED" },
      ]);
    } finally {
      publish.mockRestore();
    }
  });

  it("does it once: the same event again, or another event for the same payment, changes nothing", async () => {
    const { orderId, total } = await order([[books.a, 1]]);
    const eventId = `evt_auth_${tag}_once`;
    await authorised(orderId, total, { eventId }).expect(204);
    await authorised(orderId, total, { eventId }).expect(204); // Stripe redelivers
    await authorised(orderId, total).expect(204); // a second event, new id
    expect((await stock())[books.a]).toBe(9);
    expect(captures).toEqual([orderId]);
  });

  it("reserves nothing when the event doesn't match the order (amount, PaymentIntent)", async () => {
    const { orderId, total } = await order([[books.a, 1]]);
    await authorised(orderId, total - 1).expect(204);
    await authorised(orderId, total, { paymentIntent: "pi_someone_else" }).expect(204);
    expect((await stock())[books.a]).toBe(10);
    expect(await status(orderId)).toBe("PENDING");
    expect(captures).toEqual([]);
  });

  it("★ sold out meanwhile: cancels the order, takes nothing, releases the card, emails", async () => {
    const { orderId, total, cookie } = await order([
      [books.a, 2],
      [books.b, 3],
    ]);
    await prisma.product.update({ where: { id: books.b }, data: { stock: 2 } }); // sold elsewhere
    const eventId = `evt_auth_${tag}_short`;
    await authorised(orderId, total, { eventId }).expect(204);

    expect(await stock()).toMatchObject({ [books.a]: 10, [books.b]: 2 }); // a untouched too
    const row = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(row).toMatchObject({ status: "CANCELLED", cancelReason: "OUT_OF_STOCK" });
    expect(await prisma.stripeEvent.count({ where: { id: eventId } })).toBe(1);
    expect(cancels).toEqual([`pi_${orderId}`]); // authorisation released: no charge, no refund
    expect(emails.sort()).toEqual([`admin-order-sold-out:${orderId}`, `order-sold-out:${orderId}`]);
    expect(captures).toEqual([]);
    // The cart keeps the books: it shows them as sold out instead.
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect((cart.body as { items: unknown[] }).items).toHaveLength(2);

    // Stripe redelivers: nothing happens a second time.
    await authorised(orderId, total, { eventId }).expect(204);
    expect(cancels).toHaveLength(1);
    expect(emails).toHaveLength(2);
  });

  it("still cancels the order and queues the emails when Stripe can't be reached", async () => {
    const { orderId, total } = await order([[books.b, 3]]);
    await prisma.product.update({ where: { id: books.b }, data: { stock: 1 } });
    cancelFails = true;
    await authorised(orderId, total).expect(204); // committed; the failure is logged
    expect(await status(orderId)).toBe("CANCELLED");
    expect(emails).toHaveLength(2);
  });

  it("★ sells the last 3 copies exactly once: 10 orders authorised at the same moment → 3 succeed", async () => {
    await prisma.product.update({ where: { id: books.c }, data: { stock: 3 } });
    const orders = [];
    for (let i = 0; i < 10; i++) orders.push(await order([[books.c, 1]])); // each sees 3 in stock
    const responses = await Promise.all(orders.map((o) => authorised(o.orderId, o.total)));
    expect(responses.map((r) => r.status)).toEqual(Array(10).fill(204));
    expect((await stock())[books.c]).toBe(0); // never negative
    const statuses = await Promise.all(orders.map((o) => status(o.orderId)));
    expect(statuses.filter((s) => s === "AUTHORIZED")).toHaveLength(3);
    expect(statuses.filter((s) => s === "CANCELLED")).toHaveLength(7); // released, not charged
    expect(cancels).toHaveLength(7);
    expect(captures.sort()).toEqual(
      orders
        .filter((_, i) => statuses[i] === "AUTHORIZED")
        .map((o) => o.orderId)
        .sort(),
    );
  });
});
