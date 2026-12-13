import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { QUEUES } from "../src/queues/queues.js";
import { testOrderNumber } from "./setup/order-number.js";

export function setup() {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let raw: Queue;
  const email = `capture-queue-${randomUUID().slice(0, 8)}@example.test`;
  const captured: string[] = [];
  const failNext = new Set<string>();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({
        capture: (_paymentIntentId: string, orderId: string) => {
          if (failNext.delete(orderId)) return Promise.reject(new Error("Stripe timed out"));
          captured.push(orderId);
          return Promise.resolve("captured");
        },
      })
      .compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    raw = new Queue(QUEUES.payments, { connection: { url: process.env.REDIS_URL! } });
    app.get(PaymentJobs).start();
  }, 60_000);

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await raw?.close();
    await app?.close();
  });

  const authorisedOrder = async (minutesAgo = 0) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status: "AUTHORIZED",
        authorizedAt: new Date(Date.now() - minutesAgo * 60_000),
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {},
        stripePaymentIntentId: `pi_${id}`,
      },
    });
    return id;
  };

  /** Waits (up to 10 s) until `done()` holds. */
  const until = async (done: () => boolean | Promise<boolean>) => {
    for (let i = 0; i < 100 && !(await done()); i++) await new Promise((r) => setTimeout(r, 100));
  };

  return {
    authorisedOrder,
    get app() {
      return app;
    },
    until,
    captured,
    failNext,
    get raw() {
      return raw;
    },
  };
}
