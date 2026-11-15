import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import { UnrecoverableError } from "bullmq";

import { AppModule } from "../src/app.module.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { CaptureImpossibleError, PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { CAPTURE_PAYMENT_JOB, CAPTURE_RETRY, captureJobId } from "../src/queues/payments.queue.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "SHIPPED" | "CANCELLED" | "EXPIRED";

/**
 * ★ The capture job (CHECKLIST 14.2) against Postgres, Stripe replaced by a recorder.
 * The BullMQ worker only calls `run()`; retries and backoff are BullMQ's, configured by
 * CAPTURE_RETRY.
 */
describe("capture job (database)", () => {
  let jobs: PaymentJobs;
  let prisma: PrismaService;
  let close: () => Promise<void>;
  const email = `capture-${randomUUID().slice(0, 8)}@example.test`;
  const captured: [string, string][] = [];
  let nextError: Error | null = null;
  let nextResult: "captured" | "already-captured" = "captured";

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({
        capture: (paymentIntentId: string, orderId: string) => {
          captured.push([paymentIntentId, orderId]);
          if (nextError) return Promise.reject(nextError);
          return Promise.resolve(nextResult);
        },
      })
      .compile();
    const app = await module.init();
    jobs = app.get(PaymentJobs);
    prisma = app.get(PrismaService);
    close = () => app.close();
  }, 60_000);

  beforeEach(() => {
    captured.length = 0;
    nextError = null;
    nextResult = "captured";
  });

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await close?.();
  });

  const orderWith = async (status: OrderStatus, paymentIntent: string | null = "pi_x") => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 117,
        totalCents: 1694,
        shippingAddress: {},
        stripePaymentIntentId: paymentIntent === "pi_x" ? `pi_${id}` : paymentIntent,
      },
    });
    return id;
  };
  const run = (orderId: string) => jobs.run({ name: CAPTURE_PAYMENT_JOB, data: { orderId } });
  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;

  it("captures an AUTHORIZED order once, with its own PaymentIntent and the order id", async () => {
    const id = await orderWith("AUTHORIZED");
    expect(await run(id)).toBe("captured");
    expect(captured).toEqual([[`pi_${id}`, id]]); // the gateway keys it capture:{orderId}
    // PAID comes from Stripe's payment_intent.succeeded webhook, not from the job.
    expect(await status(id)).toBe("AUTHORIZED");
  });

  it("is done when Stripe says it was captured already (a retried or duplicated job)", async () => {
    const id = await orderWith("AUTHORIZED");
    nextResult = "already-captured";
    expect(await run(id)).toBe("already-captured");
  });

  it("never asks Stripe for orders already paid", async () => {
    for (const s of ["PAID", "SHIPPED"] as const) {
      expect(await run(await orderWith(s))).toBe("already-captured");
    }
    expect(captured).toEqual([]);
  });

  it("★ never takes money for an order whose stock isn't reserved, or that is cancelled or expired", async () => {
    for (const s of ["PENDING", "CANCELLED", "EXPIRED"] as const) {
      expect(await run(await orderWith(s))).toBe(`skipped: ${s}`);
    }
    expect(await run(await orderWith("AUTHORIZED", null))).toBe("skipped: AUTHORIZED");
    expect(captured).toEqual([]);
  });

  it("stops retrying when the payment can never be captured", async () => {
    const id = await orderWith("AUTHORIZED");
    nextError = new CaptureImpossibleError(`pi_${id}`, "canceled");
    await expect(run(id)).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("rethrows anything else, so BullMQ retries with backoff", async () => {
    const id = await orderWith("AUTHORIZED");
    nextError = new Error("Stripe unreachable");
    const error = await run(id).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(UnrecoverableError);
  });

  it("stops on a job it doesn't know or an order that doesn't exist", async () => {
    await expect(
      jobs.run({ name: "refund-everything", data: { orderId: "x" } }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
    await expect(run(randomUUID())).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("retries 8 times, 30 s doubling (about 2 h, far inside the 7-day authorisation), one job per order", () => {
    expect(CAPTURE_RETRY).toEqual({ attempts: 8, backoff: { type: "exponential", delay: 30_000 } });
    const total = Array.from({ length: CAPTURE_RETRY.attempts - 1 }, (_, i) => 30 * 2 ** i).reduce(
      (a, b) => a + b,
    );
    expect(total / 3600).toBeLessThan(2); // seconds of waiting between the 8 attempts
    expect(captureJobId("o-1")).toBe("capture-o-1");
  });
});
