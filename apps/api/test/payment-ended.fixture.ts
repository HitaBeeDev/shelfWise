import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";
import { seedTestData } from "./payment-ended-data.fixture.js";
import { endedEvents } from "./payment-ended-events.fixture.js";
import { checkoutGuest } from "./setup/payment-requests.js";
import { stripeTestApp, stripeTestModule } from "./setup/stripe-test-app.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const SECRET = "whsec_ended_e2e";
  const tag = randomUUID().slice(0, 8);
  const email = `ended-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID() };
  const carts: string[] = [];
  const eventIds: string[] = [];
  const invalidated: string[][] = [];

  beforeAll(async () => {
    const builder = stripeTestModule(SECRET)
      .overrideProvider(PaymentGateway)
      .useValue({
        authorize: (req: AuthorizationRequest) =>
          Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "s" }),
        cancelAuthorization: () => Promise.resolve(),
      })
      .overrideProvider(PaymentsQueue)
      .useValue({ enqueueCapture: () => Promise.resolve() })
      .overrideProvider(EmailQueue)
      .useValue({ enqueue: () => Promise.resolve() })
      .overrideProvider(CacheInvalidationService)
      .useValue({
        invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
      });
    app = await stripeTestApp(builder);
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, books });
  }, 60_000);

  beforeEach(async () => {
    invalidated.length = 0;
    await prisma.product.updateMany({
      where: { id: { in: Object.values(books) } },
      data: { stock: 10 },
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({ where: { id: { in: carts } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const order = checkoutGuest(api, email, carts);

  const { send, authorise, cancel, stock, row } = endedEvents(api, () => prisma, {
    eventIds,
    tag,
    secret: SECRET,
    books,
  });

  return {
    order,
    books,
    send,
    row,
    stock,
    cancel,
    invalidated,
    get prisma() {
      return prisma;
    },
    authorise,
    tag,
  };
}
