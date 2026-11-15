import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import Stripe from "stripe";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { type AppConfig, loadConfig } from "../src/config/config.module.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

type Status = "PENDING" | "PAID" | "FULFILLED" | "SHIPPED" | "DELIVERED";

/**
 * ★ Refunds (CHECKLIST 14.2, review 2026-11-11): REFUNDED, and stock back only when the
 * copies never left the shop. Signed `charge.refunded` webhooks against Postgres.
 */
describe("charge refunded (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_refunded_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `refunded-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const eventIds: string[] = [];
  const invalidated: string[][] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripeWebhookVerifier)
      .useValue(
        new StripeWebhookVerifier({
          env: { STRIPE_WEBHOOK_SECRET: SECRET },
        } as unknown as AppConfig),
      )
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      })
      .compile();
    app = module.createNestApplication({ rawBody: true });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `refunded-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.product.create({
      data: {
        id: book,
        slug: `refunded-${tag}`,
        isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
        workId,
        genreId,
        title: `Refunded ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 5,
      },
    });
  }, 60_000);

  beforeEach(async () => {
    invalidated.length = 0;
    await prisma.product.update({ where: { id: book }, data: { stock: 5 } });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  /** An order of 2 copies (2 × 12,99 € + 3,95 € = 29,93 €) in the given status. */
  const orderWith = async (status: Status) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        subtotalCents: 2598,
        shippingCents: 395,
        vatCents: 196,
        totalCents: 2993,
        shippingAddress: {},
        stripePaymentIntentId: `pi_${id}`,
        items: {
          create: [
            {
              productId: book,
              title: "T",
              authorNames: "A",
              format: "PAPERBACK",
              isbn: "9780000000000",
              unitPriceCents: 1299,
              quantity: 2,
              vatRateBps: 700,
            },
          ],
        },
      },
    });
    return id;
  };
  const refunded = (orderId: string, opts: { amountRefunded?: number; eventId?: string } = {}) => {
    const id = opts.eventId ?? `evt_ref_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    const amountRefunded = opts.amountRefunded ?? 2993;
    const payload = JSON.stringify({
      id,
      object: "event",
      type: "charge.refunded",
      data: {
        object: {
          id: `ch_${orderId}`,
          object: "charge",
          payment_intent: `pi_${orderId}`,
          currency: "eur",
          amount: 2993,
          amount_refunded: amountRefunded,
          refunded: amountRefunded === 2993,
        },
      },
    });
    return request(app.getHttpServer())
      .post("/api/v1/payments/webhook")
      .set("Content-Type", "application/json")
      .set(
        "Stripe-Signature",
        Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET }),
      )
      .send(payload);
  };
  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;
  const stock = async () => (await prisma.product.findUniqueOrThrow({ where: { id: book } })).stock;

  it("refunds an order before dispatch and puts its copies back, once", async () => {
    for (const s of ["PAID", "FULFILLED"] as const) {
      await prisma.product.update({ where: { id: book }, data: { stock: 5 } });
      const id = await orderWith(s);
      const eventId = `evt_ref_${tag}_${s}`;
      await refunded(id, { eventId }).expect(204);
      expect(await status(id)).toBe("REFUNDED");
      expect(await stock()).toBe(7);
      await refunded(id, { eventId }).expect(204); // Stripe redelivers
      await refunded(id).expect(204); // another event for the same charge
      expect(await stock()).toBe(7); // not twice
    }
    expect(invalidated).toEqual([
      ["books", `book:refunded-${tag}`],
      ["books", `book:refunded-${tag}`],
    ]);
  });

  it("★ after dispatch: REFUNDED, but the stock waits for the returned copy", async () => {
    for (const s of ["SHIPPED", "DELIVERED"] as const) {
      const id = await orderWith(s);
      await refunded(id).expect(204);
      expect(await status(id)).toBe("REFUNDED");
    }
    expect(await stock()).toBe(5);
    expect(invalidated).toEqual([]);
  });

  it("leaves the order as it is for a partial refund", async () => {
    const id = await orderWith("PAID");
    await refunded(id, { amountRefunded: 500 }).expect(204);
    expect(await status(id)).toBe("PAID");
    expect(await stock()).toBe(5);
  });

  it("changes nothing for an order that was never captured, or a payment it doesn't know", async () => {
    const id = await orderWith("PENDING");
    await refunded(id).expect(204);
    expect(await status(id)).toBe("PENDING");
    await refunded(randomUUID()).expect(204); // no order with that PaymentIntent
    expect(await stock()).toBe(5);
  });
});
