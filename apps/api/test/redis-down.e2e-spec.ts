import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

import { type INestApplication, Logger } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";
import { PRODUCER_TIMEOUT_MS, QueueUnavailableError } from "../src/queues/queues.js";
import { RATE_LIMITS_ENABLED } from "../src/rate-limit/rate-limit.module.js";

/** Per request, generous for a loaded CI machine; Redis waits made it 3 s and more. */
const MAX_MS = 1_500;

/** A random ISBN-13 with a correct check digit (the book page validates it). */
function validIsbn(): string {
  const body = `978${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + String((10 - (sum % 10)) % 10);
}

/**
 * ★ Redis down (CHECKLIST 16): the shop keeps working from Postgres, slower, and never
 * shows a Redis error. The whole app (cache, rate limiter, queues) points at a port
 * nothing listens on; rate limits are on, as in production. Every customer route answers
 * normally within a bound, and the failures only reach the logs.
 */
describe("Redis down (database only)", () => {
  let app: INestApplication<App>;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const bookId = randomUUID();
  const slug = `rd-${tag}`;
  const warnings: string[] = [];

  beforeAll(async () => {
    const base = loadConfig().env;
    const env = { ...base, REDIS_URL: "redis://localhost:6399" };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig(env))
      .overrideProvider(RATE_LIMITS_ENABLED)
      .useValue(true)
      .overrideProvider(PaymentGateway)
      .useValue({
        authorize: (req: { orderId: string }) =>
          Promise.resolve({
            paymentIntentId: `pi_test_${req.orderId}`,
            clientSecret: `pi_test_${req.orderId}_secret_x`,
          }),
      })
      .compile();
    app = module.createNestApplication();
    configureApp(app, env);
    vi.spyOn(Logger.prototype, "warn").mockImplementation((message: unknown) => {
      warnings.push(String(message));
    });
    await app.init();
    await app.get(EmbeddingService).warmUp(); // the model load isn't what's measured

    const { PrismaService } = await import("../src/prisma/prisma.service.js");
    const prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug, name: "RD" } });
    await prisma.work.create({ data: { id: workId, title: `RD ${tag}` } });
    await prisma.product.create({
      data: {
        id: bookId,
        slug,
        isbn: validIsbn(),
        workId,
        genreId,
        title: `RD ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 10,
      },
    });
  }, 60_000);

  afterAll(async () => {
    vi.restoreAllMocks();
    if (app) {
      const { PrismaService } = await import("../src/prisma/prisma.service.js");
      const prisma = app.get(PrismaService);
      await prisma.order.deleteMany({ where: { items: { some: { productId: bookId } } } });
      await prisma.cart.deleteMany({ where: { items: { some: { productId: bookId } } } });
      await prisma.product.deleteMany({ where: { id: bookId } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
      await app.close();
    }
  });

  const api = () => request(app.getHttpServer());

  /** The response and how long it took. */
  async function timed<T>(fn: () => Promise<T>): Promise<[T, number]> {
    const start = performance.now();
    const result = await fn();
    return [result, performance.now() - start];
  }

  const customer = [
    ["GET /genres", () => api().get(`${API_PREFIX}/genres`)],
    ["GET /books", () => api().get(`${API_PREFIX}/books`)],
    ["GET /books/:slug", () => api().get(`${API_PREFIX}/books/${slug}`)],
    ["GET /books/:slug/similar", () => api().get(`${API_PREFIX}/books/${slug}/similar`)],
    ["GET /search", () => api().get(`${API_PREFIX}/search`).query({ q: "spannender Krimi" })],
  ] as const;

  it.each(customer)(
    "★ %s answers from the database, quickly, with no Redis error",
    async (_, send) => {
      const [res, ms] = await timed(() => send());
      expect(res.status).toBe(200);
      // Before: each Redis command waited for a reconnect attempt, 3–29 s a request.
      expect(ms).toBeLessThan(MAX_MS);
      expect(JSON.stringify(res.body)).not.toMatch(/redis|ECONNREFUSED|unavailable/i);
      // The rate limiter lets it through, counting nothing, instead of failing it.
      expect(res.headers["x-ratelimit-remaining"]).toBe(res.headers["x-ratelimit-limit"]);
    },
  );

  it("★ cart and checkout work: a guest adds a book and gets a payment to confirm", async () => {
    const cart = await api().get(`${API_PREFIX}/cart`).expect(200);
    const cookie = String(cart.headers["set-cookie"]).split(";")[0]!;
    const [added, addMs] = await timed(() =>
      api()
        .post(`${API_PREFIX}/cart/items`)
        .set("Cookie", cookie)
        .send({ productId: bookId, quantity: 1 }),
    );
    expect(added.status).toBe(200);
    expect(addMs).toBeLessThan(MAX_MS);

    const [checkout, checkoutMs] = await timed(() =>
      api()
        .post(`${API_PREFIX}/checkout`)
        .set("Cookie", cookie)
        .send({
          email: `rd-${tag}@example.com`,
          shippingMethod: "STANDARD",
          shippingAddress: {
            fullName: "Erika Mustermann",
            line1: "Musterstraße 1",
            postalCode: "10115",
            city: "Berlin",
            country: "DE",
          },
        }),
    );
    expect(checkout.status).toBe(201);
    expect(checkoutMs).toBeLessThan(MAX_MS);
    expect(checkout.body).toMatchObject({ clientSecret: expect.any(String) as string });
  });

  it("★ queueing a job gives up within the producer timeout instead of hanging", async () => {
    const [, ms] = await timed(() => app.get(InventoryQueue).enqueueStockCheck([bookId]));
    expect(ms).toBeLessThan(PRODUCER_TIMEOUT_MS + 1_000);

    const [error, captureMs] = await timed(() =>
      app
        .get(PaymentsQueue)
        .enqueueCapture(randomUUID())
        .then(
          () => null,
          (e: unknown) => e,
        ),
    );
    expect(error).toBeInstanceOf(QueueUnavailableError);
    expect(captureMs).toBeLessThan(PRODUCER_TIMEOUT_MS + 1_000);
  });

  it("logs the outage, and readiness reports Redis down", async () => {
    const ready = await api().get(`${API_PREFIX}/health/ready`);
    expect(ready.status).toBe(503);
    expect(JSON.stringify(ready.body)).toContain("redis");

    const logged = warnings.join("\n");
    expect(logged).toMatch(/Unreachable, retrying in the background/);
    expect(logged).toMatch(/not rate limiting/);
    expect(logged).toMatch(/Stock check not queued/);
  });
});
