import { randomUUID } from "node:crypto";

import { Test, type TestingModule } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { OrderExpiryService } from "../src/modules/payments/order-expiry.service.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED" | "EXPIRED";

const HOUR = 60 * 60 * 1000;

export function setup() {
  let expiry: OrderExpiryService;
  let prisma: PrismaService;
  let app: TestingModule;
  const email = `expiry-${randomUUID().slice(0, 8)}@example.test`;
  const cancelled: [string, string][] = [];
  /** Payment ids whose cancel fails as if Stripe were unreachable. */
  const unreachable = new Set<string>();
  /** Runs while the cancel is "at Stripe", i.e. while the expiry holds the order lock. */
  let duringCancel: (() => void) | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({
        cancelAuthorization: async (paymentIntentId: string, orderId: string) => {
          duringCancel?.();
          await new Promise((r) => setTimeout(r, 50)); // a round trip to Stripe
          if (unreachable.has(paymentIntentId)) throw new Error("Stripe unreachable");
          cancelled.push([paymentIntentId, orderId]);
        },
      })
      .compile();
    app = await module.init();
    expiry = app.get(OrderExpiryService);
    prisma = app.get(PrismaService);
  }, 60_000);

  beforeEach(() => {
    cancelled.length = 0;
    unreachable.clear();
    duringCancel = null;
  });

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await app?.close();
  });

  const orderWith = async (status: OrderStatus, ageHours: number, withPayment = true) => {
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
        stripePaymentIntentId: withPayment ? `pi_${id}` : null,
        createdAt: new Date(Date.now() - ageHours * HOUR),
      },
    });
    return id;
  };
  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;
  const cancelledFor = (...ids: string[]) => cancelled.filter(([, id]) => ids.includes(id));

  return {
    orderWith,
    get expiry() {
      return expiry;
    },
    status,
    cancelledFor,
    unreachable,
    get duringCancel() {
      return duringCancel;
    },
    set duringCancel(value: typeof duringCancel) {
      duringCancel = value;
    },
    get prisma() {
      return prisma;
    },
    get jobs() {
      return app.get(PaymentJobs);
    },
  };
}
