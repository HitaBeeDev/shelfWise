import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AdminEvents } from "../src/modules/events/admin-events.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { capturedOrderData } from "./captured-order-data.fixture.js";
import { sendStripeEvent } from "./setup/payment-requests.js";
import { stripeTestApp, stripeTestModule } from "./setup/stripe-test-app.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_captured_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `captured-${tag}@example.test`;
  const emails: string[] = [];
  const published: unknown[] = [];
  const eventIds: string[] = [];

  beforeAll(async () => {
    const builder = stripeTestModule(SECRET)
      .overrideProvider(EmailQueue)
      .useValue({
        enqueue: (name: string, orderId: string) => (
          emails.push(`${name}:${orderId}`),
          Promise.resolve()
        ),
      });
    app = await stripeTestApp(builder);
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

  const { orderWith } = capturedOrderData(() => prisma, email);

  const captured = (orderId: string, opts: { eventId?: string; amount?: number } = {}) => {
    const id = opts.eventId ?? `evt_cap_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    return sendStripeEvent(() => request(app.getHttpServer()), SECRET, {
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
  };
  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;

  return {
    orderWith,
    captured,
    status,
    emails,
    published,
    tag,
  };
}
