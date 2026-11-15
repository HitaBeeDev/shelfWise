import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import {
  CAPTURE_FLAG_AFTER_MS,
  CaptureWatchService,
} from "../src/modules/payments/capture-watch.service.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../src/queues/email.queue.js";
import {
  CAPTURE_RETRY,
  FLAG_STUCK_CAPTURES_EVERY,
  FLAG_STUCK_CAPTURES_JOB,
  PAYMENTS_SCHEDULES,
} from "../src/queues/payments.queue.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED";

const HOUR = 60 * 60 * 1000;

/**
 * ★ AUTHORIZED orders still not captured a day after authorisation are flagged to the
 * admin, once, well before the ~7-day authorisation lapses (CHECKLIST 14.3). Against
 * Postgres; the email queue replaced by a recorder. Other test files may share the
 * database, so every check looks at this file's orders only.
 */
describe("capture watch (database)", () => {
  let watch: CaptureWatchService;
  let jobs: PaymentJobs;
  let prisma: PrismaService;
  let close: () => Promise<void>;
  const email = `watch-${randomUUID().slice(0, 8)}@example.test`;
  const queued: [string, string][] = [];
  let redisDown = false;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailQueue)
      .useValue({
        enqueue: (name: string, orderId: string) => {
          if (redisDown) return Promise.reject(new Error("ECONNREFUSED"));
          queued.push([name, orderId]);
          return Promise.resolve();
        },
      })
      .compile();
    const app = await module.init();
    watch = app.get(CaptureWatchService);
    jobs = app.get(PaymentJobs);
    prisma = app.get(PrismaService);
    close = () => app.close();
  }, 60_000);

  beforeEach(() => {
    queued.length = 0;
    redisDown = false;
  });

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await close?.();
  });

  const orderWith = async (status: OrderStatus, authorisedHoursAgo: number) => {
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
        stripePaymentIntentId: `pi_${id}`,
        authorizedAt: new Date(Date.now() - authorisedHoursAgo * HOUR),
      },
    });
    return id;
  };
  const alertsFor = (...ids: string[]) => queued.filter(([, id]) => ids.includes(id));
  const flaggedAt = async (id: string) =>
    (
      await prisma.order.findUniqueOrThrow({
        where: { id },
        select: { captureFlaggedAt: true, status: true },
      })
    ).captureFlaggedAt;

  it("★ alerts the admin about an order AUTHORIZED for over 24 h, and changes nothing else", async () => {
    const id = await orderWith("AUTHORIZED", 25);
    await watch.flagStuck();
    expect(alertsFor(id)).toEqual([[EMAIL_JOBS.adminCaptureStuck, id]]);
    expect(await flaggedAt(id)).toBeInstanceOf(Date);
    // The payment is the admin's call: still AUTHORIZED, still capturable.
    expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe("AUTHORIZED");
  });

  it("alerts once per order, however often it runs", async () => {
    const id = await orderWith("AUTHORIZED", 30);
    await watch.flagStuck();
    await watch.flagStuck();
    expect(alertsFor(id)).toHaveLength(1);
  });

  it("leaves orders still within the capture retries, and orders not AUTHORIZED, alone", async () => {
    const fresh = await orderWith("AUTHORIZED", 3); // capture job may still be retrying
    const others = await Promise.all(
      (["PENDING", "PAID", "CANCELLED"] as const).map((s) => orderWith(s, 72)),
    );
    await watch.flagStuck();
    expect(alertsFor(fresh, ...others)).toEqual([]);
    expect(await flaggedAt(fresh)).toBeNull();
  });

  it("doesn't mark an order flagged when the alert couldn't be queued; the next run does", async () => {
    const id = await orderWith("AUTHORIZED", 26);
    redisDown = true;
    const first = await watch.flagStuck();
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(await flaggedAt(id)).toBeNull();

    redisDown = false;
    await watch.flagStuck();
    expect(alertsFor(id)).toEqual([[EMAIL_JOBS.adminCaptureStuck, id]]);
    expect(await flaggedAt(id)).toBeInstanceOf(Date);
  });

  it("runs hourly as a payments job, after the capture retries and days before the authorisation lapses", async () => {
    const id = await orderWith("AUTHORIZED", 25);
    await jobs.run({ name: FLAG_STUCK_CAPTURES_JOB, data: {} });
    expect(alertsFor(id)).toHaveLength(1);

    expect(FLAG_STUCK_CAPTURES_EVERY).toBe("5 * * * *");
    expect(PAYMENTS_SCHEDULES).toHaveProperty(FLAG_STUCK_CAPTURES_JOB, FLAG_STUCK_CAPTURES_EVERY);
    // Retries between attempts: 30 s doubling, 7 waits ≈ 64 min, well inside 24 h …
    const retrying = (2 ** (CAPTURE_RETRY.attempts - 1) - 1) * CAPTURE_RETRY.backoff.delay;
    expect(retrying).toBeLessThan(CAPTURE_FLAG_AFTER_MS);
    // … and the alert (at most 24 h + 1 h) leaves the admin ~6 days of the ~7.
    expect(CAPTURE_FLAG_AFTER_MS + HOUR).toBeLessThanOrEqual(25 * HOUR);
  });
});
