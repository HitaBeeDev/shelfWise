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
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";

/**
 * ★ Failed and cancelled payments (CHECKLIST 14.2): real cart, checkout and signed
 * webhooks; a cancellation after authorisation gives the reserved copies back, once.
 */
describe("payment failed or cancelled (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_ended_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `ended-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID() };
  const carts: string[] = [];
  const eventIds: string[] = [];
  const invalidated: string[][] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({
        authorize: (req: AuthorizationRequest) =>
          Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "s" }),
        cancelAuthorization: () => Promise.resolve(),
      })
      .overrideProvider(StripeWebhookVerifier)
      .useValue(
        new StripeWebhookVerifier({
          env: { STRIPE_WEBHOOK_SECRET: SECRET },
        } as unknown as AppConfig),
      )
      .overrideProvider(PaymentsQueue)
      .useValue({ enqueueCapture: () => Promise.resolve() })
      .overrideProvider(EmailQueue)
      .useValue({ enqueue: () => Promise.resolve() })
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      })
      .compile();
    app = module.createNestApplication({ rawBody: true });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `ended-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [name, id] of Object.entries(books)) {
      await prisma.product.create({
        data: {
          id,
          slug: `ended-${tag}-${name}`,
          isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
          workId,
          genreId,
          title: `Ended ${name} ${tag}`,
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
    invalidated.length = 0;
    await prisma.product.updateMany({
      where: { id: { in: Object.values(books) } },
      data: { stock: 10 },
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
    const body = checkoutResponseSchema.parse(
      (
        await api()
          .post("/api/v1/checkout")
          .set("Cookie", cookie)
          .send({
            email,
            shippingMethod: "STANDARD",
            shippingAddress: {
              fullName: "E M",
              line1: "Str. 1",
              postalCode: "10115",
              city: "Berlin",
            },
          })
          .expect(201)
      ).body,
    );
    return { orderId: body.orderId, total: body.totals.totalCents };
  };
  /** A signed PaymentIntent event for an order, posted to the webhook. */
  const send = (
    type: string,
    orderId: string,
    object: Record<string, unknown>,
    opts: { eventId?: string; paymentIntent?: string } = {},
  ) => {
    const id = opts.eventId ?? `evt_end_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    const payload = JSON.stringify({
      id,
      object: "event",
      type,
      data: {
        object: {
          id: opts.paymentIntent ?? `pi_${orderId}`,
          object: "payment_intent",
          currency: "eur",
          metadata: { orderId },
          ...object,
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
  const authorise = (orderId: string, amount: number) =>
    send("payment_intent.amount_capturable_updated", orderId, {
      status: "requires_capture",
      amount,
      amount_capturable: amount,
    });
  const cancel = (orderId: string, opts: { eventId?: string; paymentIntent?: string } = {}) =>
    send(
      "payment_intent.canceled",
      orderId,
      { status: "canceled", cancellation_reason: "automatic" },
      opts,
    );
  const stock = async () =>
    Object.fromEntries(
      (
        await prisma.product.findMany({
          where: { id: { in: Object.values(books) } },
          select: { id: true, stock: true },
        })
      ).map((p) => [p.id, p.stock]),
    );
  const row = (id: string) => prisma.order.findUniqueOrThrow({ where: { id } });

  it("keeps the order PENDING after a declined card: the customer can try another card", async () => {
    const { orderId } = await order([[books.a, 1]]);
    await send("payment_intent.payment_failed", orderId, {
      status: "requires_payment_method",
      last_payment_error: { code: "card_declined", decline_code: "insufficient_funds" },
    }).expect(204);
    expect(await row(orderId)).toMatchObject({ status: "PENDING", cancelReason: null });
    expect((await stock())[books.a]).toBe(10);
  });

  it("cancels a PENDING order whose payment was cancelled; no stock to give back", async () => {
    const { orderId } = await order([[books.a, 1]]);
    await cancel(orderId).expect(204);
    expect(await row(orderId)).toMatchObject({
      status: "CANCELLED",
      cancelReason: "PAYMENT_FAILED",
    });
    expect((await stock())[books.a]).toBe(10);
    expect(invalidated).toEqual([]);
  });

  it("★ gives the reserved copies back, once, when an authorised payment is cancelled", async () => {
    const { orderId, total } = await order([
      [books.a, 2],
      [books.b, 3],
    ]);
    await authorise(orderId, total).expect(204);
    expect(await stock()).toEqual({ [books.a]: 8, [books.b]: 7 }); // reserved
    invalidated.length = 0; // the reservation refreshed the pages too

    const eventId = `evt_end_${tag}_lapsed`;
    await cancel(orderId, { eventId }).expect(204); // authorisation lapsed
    expect(await row(orderId)).toMatchObject({
      status: "CANCELLED",
      cancelReason: "PAYMENT_FAILED",
    });
    expect(await stock()).toEqual({ [books.a]: 10, [books.b]: 10 }); // back on the shelf
    expect(invalidated).toEqual([
      expect.arrayContaining(["books", `book:ended-${tag}-a`, `book:ended-${tag}-b`]),
    ]);

    await cancel(orderId, { eventId }).expect(204); // Stripe redelivers
    await cancel(orderId).expect(204); // another event for the same payment
    expect(await stock()).toEqual({ [books.a]: 10, [books.b]: 10 }); // not twice
  });

  it("leaves our own cancellations alone: the sold-out reason is kept", async () => {
    const { orderId, total } = await order([[books.a, 3]]);
    await prisma.product.update({ where: { id: books.a }, data: { stock: 1 } });
    await authorise(orderId, total).expect(204); // sold out → CANCELLED (OUT_OF_STOCK)
    await cancel(orderId).expect(204); // Stripe confirms the cancellation
    expect(await row(orderId)).toMatchObject({ status: "CANCELLED", cancelReason: "OUT_OF_STOCK" });
    expect((await stock())[books.a]).toBe(1); // nothing was reserved, nothing given back
  });

  it("changes nothing for a paid order, or for another order's PaymentIntent", async () => {
    const paid = await order([[books.a, 1]]);
    await prisma.order.update({ where: { id: paid.orderId }, data: { status: "PAID" } });
    await cancel(paid.orderId).expect(204);
    expect((await row(paid.orderId)).status).toBe("PAID");

    const other = await order([[books.b, 1]]);
    await cancel(other.orderId, { paymentIntent: "pi_someone_else" }).expect(204);
    expect((await row(other.orderId)).status).toBe("PENDING");
  });
});
