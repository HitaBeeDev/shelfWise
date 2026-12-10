import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import { RATE_LIMITS_ENABLED } from "../src/rate-limit/rate-limit.module.js";
import { RedisService } from "../src/redis/redis.service.js";

const SECRET = "internal-secret-for-the-rate-limit-e2e-test";

export function setup(redisDb = 5) {
  let app: INestApplication<App>;
  let redis: RedisService;
  let ipCounter = 0;
  const nextIp = () => `203.0.113.${++ipCounter}`;

  beforeAll(async () => {
    const base = loadConfig().env;
    const env = {
      ...base,
      REDIS_URL: `${base.REDIS_URL.replace(/\/\d*$/, "")}/${redisDb}`,
      TRUST_PROXY_HOPS: 1,
      INTERNAL_API_SECRET: SECRET,
    };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig(env))
      .overrideProvider(RATE_LIMITS_ENABLED)
      .useValue(true)
      .compile();
    app = module.createNestApplication();
    configureApp(app, env);
    await app.init();
    redis = app.get(RedisService);
    await redis.flushdb();
  });

  afterAll(async () => {
    await redis.flushdb();
    await app.close();
  });

  const search = (ip: string) =>
    request(app.getHttpServer()).get(`${API_PREFIX}/search`).set("X-Forwarded-For", ip);

  return {
    nextIp,
    search,
    get redis() {
      return redis;
    },
    get app() {
      return app;
    },
  };
}
