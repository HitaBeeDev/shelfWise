import { randomUUID } from "node:crypto";

import { Test, type TestingModule } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { CaptureWatchService } from "../src/modules/payments/capture-watch.service.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { testOrderNumber } from "./setup/order-number.js";

type OrderStatus = "PENDING" | "AUTHORIZED" | "PAID" | "CANCELLED";

const HOUR = 60 * 60 * 1000;

export function setup() {
  let watch: CaptureWatchService;
  let prisma: PrismaService;
  let app: TestingModule;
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
    app = await module.init();
    watch = app.get(CaptureWatchService);
    prisma = app.get(PrismaService);
  }, 60_000);

  beforeEach(() => {
    queued.length = 0;
    redisDown = false;
  });

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await app?.close();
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

  return {
    orderWith,
    get watch() {
      return watch;
    },
    alertsFor,
    flaggedAt,
    get prisma() {
      return prisma;
    },
    get redisDown() {
      return redisDown;
    },
    set redisDown(value: typeof redisDown) {
      redisDown = value;
    },
    get jobs() {
      return app.get(PaymentJobs);
    },
  };
}
