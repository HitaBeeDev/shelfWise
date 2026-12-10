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
import { RATE_LIMITS_ENABLED } from "../src/rate-limit/rate-limit.module.js";
import { seedTestData } from "./redis-down-data.fixture.js";

export function setup() {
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
    await seedTestData(prisma, { genreId, slug, workId, tag, bookId });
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

  return {
    customer,
    timed,
    get app() {
      return app;
    },
    bookId,
    api,
    warnings,
    tag,
  };
}
