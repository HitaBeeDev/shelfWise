import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./payment-refunded-data.fixture.js";
import { refundedOrderData } from "./refunded-order-data.fixture.js";
import { sendStripeEvent } from "./setup/payment-requests.js";
import { stripeTestApp, stripeTestModule } from "./setup/stripe-test-app.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_refunded_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `refunded-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const eventIds: string[] = [];
  const invalidated: string[][] = [];

  beforeAll(async () => {
    const builder = stripeTestModule(SECRET)
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      });
    app = await stripeTestApp(builder);
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, book });
  }, 60_000);

  beforeEach(async () => {
    invalidated.length = 0;
    await prisma.product.update({ where: { id: book }, data: { stock: 5 } });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const { orderWith } = refundedOrderData(() => prisma, email, book);

  const refunded = (orderId: string, opts: { amountRefunded?: number; eventId?: string } = {}) => {
    const id = opts.eventId ?? `evt_ref_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    const amountRefunded = opts.amountRefunded ?? 2993;
    return sendStripeEvent(() => request(app.getHttpServer()), SECRET, {
      id,
      object: "event",
      type: "charge.refunded",
      data: {
        object: {
          id: `ch_${orderId}`,
          object: "charge",
          payment_intent: `pi_${orderId}`,
          currency: "eur",
          amount: 2993,
          amount_refunded: amountRefunded,
          refunded: amountRefunded === 2993,
        },
      },
    });
  };
  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;
  const stock = async () => (await prisma.product.findUniqueOrThrow({ where: { id: book } })).stock;

  return {
    get prisma() {
      return prisma;
    },
    book,
    orderWith,
    tag,
    refunded,
    status,
    stock,
    invalidated,
  };
}
