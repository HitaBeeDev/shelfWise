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
import { HealthModule } from "./health.module.js";

export const database = { query: vi.fn<() => Promise<unknown>>() };
export const redis = { ping: vi.fn<() => Promise<string>>() };
export const hang = () => new Promise<never>(() => undefined);

@Global()
@Module({
  providers: [
    { provide: PrismaService, useValue: { $queryRaw: () => database.query() } },
    { provide: RedisService, useValue: { ping: () => redis.ping() } },
  ],
  exports: [PrismaService, RedisService],
})
class FakeClientsModule {}

export function setup() {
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

  function expectNotReady(res: request.Response, checks: Record<string, "up" | "down">) {
    expect(res.status).toBe(503);
    const body = apiErrorSchema.parse(res.body);
    expect(body).toMatchObject({ statusCode: 503, error: "Service Unavailable" });
    expect(healthSchema.parse(body.details)).toEqual({ status: "error", checks });
  }

  return {
    get,
    get app() {
      return app;
    },
    expectNotReady,
  };
}
