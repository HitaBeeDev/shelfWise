import { Global, INestApplication, Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { API_PREFIX, apiErrorSchema, healthSchema } from "@shelfwise/shared";
import { ZodSerializerInterceptor } from "nestjs-zod";
import request from "supertest";
import type { App } from "supertest/types.js";

import { configureApp } from "../app.setup.js";
import { AllExceptionsFilter } from "../common/exception.filter.js";
import { ValidationPipe } from "../common/validation.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { RedisService } from "../redis/redis.service.js";
import { CHECK_TIMEOUT_MS } from "./health.controller.js";
import { HealthModule } from "./health.module.js";

/** Stand-ins whose behaviour each test sets: answer, fail, or hang. */
const database = { query: vi.fn<() => Promise<unknown>>() };
const redis = { ping: vi.fn<() => Promise<string>>() };
const hang = () => new Promise<never>(() => undefined);

/** Global like the real PrismaModule and RedisModule, so HealthModule finds them the same way. */
@Global()
@Module({
  providers: [
    { provide: PrismaService, useValue: { $queryRaw: () => database.query() } },
    { provide: RedisService, useValue: { ping: () => redis.ping() } },
  ],
  exports: [PrismaService, RedisService],
})
class FakeClientsModule {}

describe("health endpoints", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [FakeClientsModule, HealthModule],
      providers: [
        { provide: APP_PIPE, useClass: ValidationPipe },
        { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app, { WEB_ORIGIN: ["http://localhost:3000"] });
    await app.init();
  });

  beforeEach(() => {
    database.query.mockResolvedValue([{ "?column?": 1 }]);
    redis.ping.mockResolvedValue("PONG");
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(`${API_PREFIX}${path}`);

  /** A 503 in the contract's error shape, with the per-dependency states in details. */
  function expectNotReady(res: request.Response, checks: Record<string, "up" | "down">) {
    expect(res.status).toBe(503);
    const body = apiErrorSchema.parse(res.body);
    expect(body).toMatchObject({ statusCode: 503, error: "Service Unavailable" });
    expect(healthSchema.parse(body.details)).toEqual({ status: "error", checks });
  }

  it("is live, in the contract's shape", async () => {
    const res = await get("/health").expect(200);
    expect(healthSchema.parse(res.body)).toEqual({ status: "ok" });
  });

  it("stays live while every dependency is down: nothing to restart", async () => {
    database.query.mockRejectedValue(new Error("ECONNREFUSED"));
    redis.ping.mockRejectedValue(new Error("ECONNREFUSED"));
    await get("/health").expect(200);
  });

  it("is ready when Postgres and Redis both answer", async () => {
    const res = await get("/health/ready").expect(200);
    expect(healthSchema.parse(res.body)).toEqual({
      status: "ok",
      checks: { database: "up", redis: "up" },
    });
  });

  it("is not ready without the database, and says which dependency failed", async () => {
    database.query.mockRejectedValue(
      new Error('connect ECONNREFUSED db.internal:5432 (user "shelfwise")'),
    );
    const res = await get("/health/ready");
    expectNotReady(res, { database: "down", redis: "up" });
    // Why it failed stays in the log.
    expect(JSON.stringify(res.body)).not.toContain("db.internal");
  });

  it("is not ready without Redis, or when it answers something other than PONG", async () => {
    redis.ping.mockRejectedValue(new Error("Connection is closed."));
    expectNotReady(await get("/health/ready"), { database: "up", redis: "down" });

    redis.ping.mockResolvedValue("LOADING");
    expectNotReady(await get("/health/ready"), { database: "up", redis: "down" });
  });

  it(
    "answers 503 in time when a dependency hangs, instead of hanging too",
    async () => {
      database.query.mockImplementation(hang);
      const started = Date.now();
      expectNotReady(await get("/health/ready"), { database: "down", redis: "up" });
      expect(Date.now() - started).toBeLessThan(CHECK_TIMEOUT_MS + 1_000);
    },
    CHECK_TIMEOUT_MS + 3_000,
  );

  it("documents both endpoints in Swagger, under the prefix", async () => {
    const res = await request(app.getHttpServer()).get("/docs/json").expect(200);
    const paths = Object.keys((res.body as { paths: Record<string, unknown> }).paths);
    expect(paths).toEqual(
      expect.arrayContaining([`${API_PREFIX}/health`, `${API_PREFIX}/health/ready`]),
    );
  });
});
