import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { orderPaidEventSchema } from "@shelfwise/shared";
import Stripe from "stripe";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { type AppConfig, loadConfig } from "../src/config/config.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";

type Status = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED" | "EXPIRED";

/**
 * ★ The money was captured (CHECKLIST 14.2): signed `payment_intent.succeeded` →
 * AUTHORIZED → PAID, then the confirmation email and `order.paid`, each exactly once.
 */
describe("payment captured (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_captured_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `captured-${tag}@example.test`;
  const emails: string[] = [];
  const published: unknown[] = [];
  const eventIds: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripeWebhookVerifier)
      .useValue(
        new StripeWebhookVerifier({
          env: { STRIPE_WEBHOOK_SECRET: SECRET },
        } as unknown as AppConfig),
      )
      .overrideProvider(EmailQueue)
      .useValue({
        enqueue: (name: string, orderId: string) => (
          emails.push(`${name}:${orderId}`),
          Promise.resolve()
        ),
      })
      .compile();
    app = module.createNestApplication({ rawBody: true });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    // The real publisher (it validates every payload), watched.
    const events = app.get(AdminEvents);
    const publish = events.publish.bind(events);
    vi.spyOn(events, "publish").mockImplementation(async (event) => {
      await publish(event); // throws on a payload that breaks the shared schema
      published.push(event);
    });
  }, 60_000);

  beforeEach(() => {
    emails.length = 0;
    published.length = 0;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
    }
    await app?.close();
  });

  let counter = 0;
  const orderWith = async (status: Status) => {
    const id = randomUUID();
    counter += 1;
    await prisma.order.create({
      data: {
        id,
        // Valid for orderNumberSchema, and 1999 can never collide with a real or demo order.
        number: `SW-1999-${String(counter * 1000 + Math.floor(Math.random() * 1000)).padStart(6, "0")}`,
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

  const captured = (orderId: string, opts: { eventId?: string; amount?: number } = {}) => {
    const id = opts.eventId ?? `evt_cap_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    const payload = JSON.stringify({
      id,
      object: "event",
      type: "payment_intent.succeeded",
      data: {
        object: {
          id: `pi_${orderId}`,
          object: "payment_intent",
          status: "succeeded",
          currency: "eur",
          amount: 2993,
          amount_received: opts.amount ?? 2993,
          metadata: { orderId },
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

  it("marks an AUTHORIZED order PAID, queues the confirmation and publishes order.paid", async () => {
    const id = await orderWith("AUTHORIZED");
    await captured(id).expect(204);
    expect(await status(id)).toBe("PAID");
    expect(emails).toEqual([`order-confirmation:${id}`]);
    // The status change (every one is announced, OrderTransactions), then order.paid.
    const names = (published as { name: string }[]).map((e) => e.name);
    expect(names.sort()).toEqual(["order.paid", "order.status_changed"]);
    const changed = (published as { name: string; payload: { from: string; to: string } }[]).find(
      (e) => e.name === "order.status_changed",
    );
    expect(changed!.payload).toMatchObject({ from: "AUTHORIZED", to: "PAID" });
    const event = (published as { name: string; payload: unknown }[]).find(
      (e) => e.name === "order.paid",
    )!;
    expect(orderPaidEventSchema.parse(event.payload)).toMatchObject({
      orderId: id,
      totalCents: 2993,
      itemCount: 2,
    });
  });

  it("does it once: redelivery and a second event for the same payment change nothing", async () => {
    const id = await orderWith("AUTHORIZED");
    const eventId = `evt_cap_${tag}_once`;
    await captured(id, { eventId }).expect(204);
    await captured(id, { eventId }).expect(204); // Stripe redelivers
    await captured(id).expect(204); // another event, new id
    expect(emails).toEqual([`order-confirmation:${id}`]);
    expect(published).toHaveLength(2); // one status change + one order.paid, not repeated
  });

  it("changes nothing when the captured amount isn't the order total", async () => {
    const id = await orderWith("AUTHORIZED");
    await captured(id, { amount: 1 }).expect(204);
    expect(await status(id)).toBe("AUTHORIZED");
    expect(emails).toEqual([]);
  });

  it("★ never marks PAID an order whose stock wasn't reserved (captured by hand), only logs it", async () => {
    for (const s of ["PENDING", "CANCELLED", "EXPIRED"] as const) {
      const id = await orderWith(s);
      await captured(id).expect(204);
      expect(await status(id)).toBe(s);
    }
    expect(emails).toEqual([]);
    expect(published).toEqual([]);
  });
});
