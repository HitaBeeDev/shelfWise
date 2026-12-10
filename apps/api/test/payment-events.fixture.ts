import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import type Stripe from "stripe";

import { AppModule } from "../src/app.module.js";
import type { EventWork } from "../src/modules/payments/payment-event-work.js";
import { PaymentEventsService } from "../src/modules/payments/payment-events.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

export function setup() {
  let events: PaymentEventsService;
  let prisma: PrismaService;
  let close: () => Promise<void>;
  const tag = randomUUID().slice(0, 8);
  const eventIds: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = await module.init();
    events = app.get(PaymentEventsService);
    prisma = app.get(PrismaService);
    close = () => app.close();
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.genre.deleteMany({ where: { slug: { startsWith: `evt-${tag}` } } });
    }
    await close?.();
  });

  const event = (type = "payment_intent.succeeded") => {
    const id = `evt_test_${tag}_${eventIds.length}`;
    eventIds.push(id);
    return { id, type, object: "event", data: { object: {} } } as unknown as Stripe.Event;
  };
  /** Work that writes one genre row named after the event. */
  const writeRow =
    (suffix = ""): EventWork =>
    async (tx, e) => {
      await tx.genre.create({
        data: { slug: `evt-${tag}-${e.id.split("_").at(-1)}${suffix}`, name: e.type },
        select: { id: true },
      });
    };
  const rows = (e: Stripe.Event) =>
    prisma.genre.count({ where: { slug: { startsWith: `evt-${tag}-${e.id.split("_").at(-1)}` } } });
  const recorded = (e: Stripe.Event) => prisma.stripeEvent.count({ where: { id: e.id } });

  return {
    event,
    get events() {
      return events;
    },
    writeRow,
    recorded,
    rows,
  };
}
