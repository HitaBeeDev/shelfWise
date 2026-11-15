import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Queue } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { captureJobId, PaymentsQueue } from "../src/queues/payments.queue.js";
import { QUEUES } from "../src/queues/queues.js";
import { testOrderNumber } from "./setup/order-number.js";

/**
 * ★ The capture job through the real `payments` queue (CHECKLIST 15 / 14.2): queued the
 * way the authorisation webhook queues it, picked up by the worker's processor, once per
 * order, and retried after a transient Stripe failure. Stripe replaced by a recorder.
 * (A dev worker running at the same time could take these jobs: stop it for this test.)
 */
describe("capture job via the queue (Redis)", () => {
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

  const authorisedOrder = async () => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status: "AUTHORIZED",
        authorizedAt: new Date(),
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

  it("★ captures an order queued by the webhook, once even when queued twice", async () => {
    const id = await authorisedOrder();
    const queue = app.get(PaymentsQueue);
    await queue.enqueueCapture(id);
    await queue.enqueueCapture(id); // a redelivered webhook: same job id, ignored
    await until(() => captured.includes(id));
    await new Promise((r) => setTimeout(r, 300));
    expect(captured.filter((c) => c === id)).toEqual([id]);
  });

  it("★ retries after a transient Stripe failure, with backoff", async () => {
    const id = await authorisedOrder();
    failNext.add(id);
    await app.get(PaymentsQueue).enqueueCapture(id);

    // The first attempt failed: the job waits for its backoff (30 s, CAPTURE_RETRY).
    const job = async () => raw.getJob(captureJobId(id));
    await until(async () => (await job())?.attemptsMade === 1);
    expect(await (await job())!.getState()).toBe("delayed");
    expect(captured).not.toContain(id);

    await (await job())!.promote(); // skip the wait
    await until(() => captured.includes(id));
    expect(captured).toContain(id);
    expect(await (await job())!.getState()).toBe("completed");
  });
});
