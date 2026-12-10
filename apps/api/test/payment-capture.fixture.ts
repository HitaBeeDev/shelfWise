import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { CAPTURE_PAYMENT_JOB } from "../src/queues/payments.queue.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "SHIPPED" | "CANCELLED" | "EXPIRED";

export function setup() {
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

  return {
    orderWith,
    run,
    captured,
    status,
    get nextResult() {
      return nextResult;
    },
    set nextResult(value: typeof nextResult) {
      nextResult = value;
    },
    get nextError() {
      return nextError;
    },
    set nextError(value: typeof nextError) {
      nextError = value;
    },
    get jobs() {
      return jobs;
    },
  };
}
