import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import {
  OrderExpiryService,
  PENDING_ORDER_TTL_MS,
} from "../src/modules/payments/order-expiry.service.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import {
  EXPIRE_PENDING_ORDERS_EVERY,
  EXPIRE_PENDING_ORDERS_JOB,
} from "../src/queues/payments.queue.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED" | "EXPIRED";

const HOUR = 60 * 60 * 1000;

/**
 * ★ Abandoned PENDING orders expire after 24 h, PaymentIntent cancelled first
 * (CHECKLIST 14.3), against Postgres; Stripe replaced by a recorder. Other test files'
 * orders may share the database, so every check looks at this file's orders only.
 */
describe("order expiry (database)", () => {
  let expiry: OrderExpiryService;
  let jobs: PaymentJobs;
  let prisma: PrismaService;
  let close: () => Promise<void>;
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
    const app = await module.init();
    expiry = app.get(OrderExpiryService);
    jobs = app.get(PaymentJobs);
    prisma = app.get(PrismaService);
    close = () => app.close();
  }, 60_000);

  beforeEach(() => {
    cancelled.length = 0;
    unreachable.clear();
    duringCancel = null;
  });

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await close?.();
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

  it("★ expires a PENDING order older than 24 h and cancels its PaymentIntent", async () => {
    const id = await orderWith("PENDING", 25);
    await expiry.expireAbandoned();
    expect(await status(id)).toBe("EXPIRED");
    expect(cancelledFor(id)).toEqual([[`pi_${id}`, id]]);
  });

  it("leaves younger PENDING orders, and orders past PENDING, alone", async () => {
    const young = await orderWith("PENDING", 23);
    const others = await Promise.all(
      (["AUTHORIZED", "PAID", "CANCELLED", "EXPIRED"] as const).map((s) => orderWith(s, 48)),
    );
    await expiry.expireAbandoned();
    expect(await status(young)).toBe("PENDING");
    expect(await Promise.all(others.map(status))).toEqual([
      "AUTHORIZED",
      "PAID",
      "CANCELLED",
      "EXPIRED",
    ]);
    expect(cancelledFor(young, ...others)).toEqual([]);
  });

  it("expires an order whose payment was never started, without asking Stripe", async () => {
    const id = await orderWith("PENDING", 30, false);
    await expiry.expireAbandoned();
    expect(await status(id)).toBe("EXPIRED");
    expect(cancelledFor(id)).toEqual([]);
  });

  it("★ keeps the order PENDING when Stripe can't be reached, and expires it on the next run", async () => {
    const stuck = await orderWith("PENDING", 26);
    const fine = await orderWith("PENDING", 26);
    unreachable.add(`pi_${stuck}`);
    const first = await expiry.expireAbandoned();
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(await status(stuck)).toBe("PENDING"); // never EXPIRED with a live payment
    expect(await status(fine)).toBe("EXPIRED"); // one failure doesn't stop the others

    unreachable.clear();
    await expiry.expireAbandoned();
    expect(await status(stuck)).toBe("EXPIRED");
    expect(cancelledFor(stuck)).toEqual([[`pi_${stuck}`, stuck]]);
  });

  it("★ an authorisation arriving during the expiry waits for it, then finds EXPIRED", async () => {
    const id = await orderWith("PENDING", 25);
    // What the authorisation webhook does: move PENDING → AUTHORIZED under the row lock.
    let authorise: Promise<number> | undefined;
    duringCancel = () => {
      // Prisma queries are lazy: the async wrapper sends it now, while the lock is held.
      authorise ??= (async () =>
        prisma.$executeRaw`
          UPDATE orders SET status = 'AUTHORIZED' WHERE id = ${id}::uuid AND status = 'PENDING'`)();
    };
    await expiry.expireAbandoned();
    expect(await authorise).toBe(0); // blocked by the lock, then no longer PENDING
    expect(await status(id)).toBe("EXPIRED");
  });

  it("runs as the repeatable payments job, every 15 minutes, after 24 h", async () => {
    const id = await orderWith("PENDING", 25);
    await jobs.run({ name: EXPIRE_PENDING_ORDERS_JOB, data: {} });
    expect(await status(id)).toBe("EXPIRED");
    expect(EXPIRE_PENDING_ORDERS_EVERY).toBe("*/15 * * * *");
    expect(PENDING_ORDER_TTL_MS).toBe(24 * HOUR);
  });
});
