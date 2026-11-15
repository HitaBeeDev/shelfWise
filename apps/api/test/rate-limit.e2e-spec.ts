import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { API_PREFIX, apiErrorSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import {
  CLIENT_IP_HEADER,
  INTERNAL_SECRET_HEADER,
  RATE_LIMITS_ENABLED,
} from "../src/rate-limit/rate-limit.module.js";
import { RATE_LIMIT_TIERS } from "../src/rate-limit/rate-limits.js";
import { RedisThrottlerStorage } from "../src/rate-limit/redis-throttler.storage.js";
import { RedisService } from "../src/redis/redis.service.js";

const SECRET = "internal-secret-for-the-rate-limit-e2e-test";

/**
 * ★ Rate limits (CHECKLIST 16) through the real app, counts in Redis (database 5, flushed).
 * The app trusts one proxy hop, as on Render, and every test sends its own client IP in
 * X-Forwarded-For, so each test starts with fresh budgets. The guard runs before
 * validation, so invalid requests (400) count too: tiers are exhausted without running a
 * real search or checkout.
 */
describe("rate limits (Redis)", () => {
  let app: INestApplication<App>;
  let redis: RedisService;
  let ipCounter = 0;
  const nextIp = () => `203.0.113.${++ipCounter}`;

  beforeAll(async () => {
    const base = loadConfig().env;
    const env = {
      ...base,
      REDIS_URL: `${base.REDIS_URL.replace(/\/\d*$/, "")}/5`,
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

  it("★ search: 30 a minute, then 429 in the contract's error shape with Retry-After", async () => {
    const ip = nextIp();
    const { limit } = RATE_LIMIT_TIERS.search;
    for (let i = 1; i <= limit; i++) {
      const res = await search(ip);
      expect(res.status).toBe(400); // no q: refused by validation, but counted
      expect(res.headers["x-ratelimit-limit"]).toBe(String(limit));
      expect(res.headers["x-ratelimit-remaining"]).toBe(String(limit - i));
    }

    const blocked = await search(ip);
    expect(blocked.status).toBe(429);
    const body = apiErrorSchema.parse(blocked.body);
    expect(body).toMatchObject({ statusCode: 429, error: "Too Many Requests" });
    expect(body.message).toContain("Too many requests");
    const retryAfter = Number(blocked.headers["retry-after"]);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
    // No IP in Redis: only hashed keys.
    expect((await redis.keys("throttle:*")).join()).not.toContain(ip);
  });

  it("budgets are per route and per client IP", async () => {
    const ip = nextIp();
    for (let i = 0; i <= RATE_LIMIT_TIERS.search.limit; i++) await search(ip);
    expect((await search(ip)).status).toBe(429);

    // Another route, same client: its own (default) budget.
    const genres = await request(app.getHttpServer())
      .get(`${API_PREFIX}/genres`)
      .set("X-Forwarded-For", ip);
    expect(genres.status).toBe(200);
    expect(genres.headers["x-ratelimit-limit"]).toBe(String(RATE_LIMIT_TIERS.default.limit));
    // Same route, another client.
    expect((await search(nextIp())).status).toBe(400);
  });

  it("★ one trusted hop: an IP the client wrote into X-Forwarded-For doesn't reset its budget", async () => {
    const ip = nextIp();
    for (let i = 0; i <= RATE_LIMIT_TIERS.search.limit; i++) await search(ip);
    // Render appends the real client after whatever the client sent.
    const spoofed = await search(`198.51.100.77, ${ip}`);
    expect(spoofed.status).toBe(429);
  });

  it("★ checkout: 5 a minute", async () => {
    const ip = nextIp();
    const checkout = () =>
      request(app.getHttpServer())
        .post(`${API_PREFIX}/checkout`)
        .set("X-Forwarded-For", ip)
        .send({});
    for (let i = 0; i < RATE_LIMIT_TIERS.checkout.limit; i++) {
      expect((await checkout()).status).not.toBe(429);
    }
    expect((await checkout()).status).toBe(429);
  });

  it("never limits the Stripe webhook or the health checks", async () => {
    const ip = nextIp();
    const live = await request(app.getHttpServer())
      .get(`${API_PREFIX}/health`)
      .set("X-Forwarded-For", ip);
    expect(live.status).toBe(200);
    expect(live.headers["x-ratelimit-limit"]).toBeUndefined();

    const webhook = await request(app.getHttpServer())
      .post(`${API_PREFIX}/payments/webhook`)
      .set("X-Forwarded-For", ip)
      .send({});
    expect(webhook.status).not.toBe(429);
    expect(webhook.headers["x-ratelimit-limit"]).toBeUndefined();
  });

  it("★ the web app's server skips the limits with the shared secret; a wrong one doesn't", async () => {
    const ip = nextIp();
    for (let i = 0; i <= RATE_LIMIT_TIERS.search.limit; i++) await search(ip);

    const internal = await search(ip).set(INTERNAL_SECRET_HEADER, SECRET);
    expect(internal.status).toBe(400);
    expect(internal.headers["x-ratelimit-limit"]).toBeUndefined();

    const wrong = await search(ip).set(INTERNAL_SECRET_HEADER, `${SECRET.slice(0, -1)}x`);
    expect(wrong.status).toBe(429);
  });

  it("★ the web server's search is limited per forwarded visitor, never per Vercel IP", async () => {
    const vercel = nextIp();
    const [visitor, other] = [nextIp(), nextIp()];
    const viaWeb = (client: string) =>
      search(vercel).set(INTERNAL_SECRET_HEADER, SECRET).set(CLIENT_IP_HEADER, client);

    for (let i = 0; i < RATE_LIMIT_TIERS.search.limit; i++) await viaWeb(visitor);
    expect((await viaWeb(visitor)).status).toBe(429);
    // Other visitors through the same web server keep their own budget; the visitor's
    // direct calls share theirs (same IP, same route).
    expect((await viaWeb(other)).status).toBe(400);
    expect((await search(visitor)).status).toBe(429);

    // Without the secret, the header is ignored: the caller's own IP counts.
    const forged = await search(nextIp()).set(CLIENT_IP_HEADER, other);
    expect(forged.status).toBe(400);
    expect(forged.headers["x-ratelimit-remaining"]).toBe(String(RATE_LIMIT_TIERS.search.limit - 1));
  });

  it("the store: fixed window, blocked past the limit, and lets requests through when Redis fails", async () => {
    const storage = app.get(RedisThrottlerStorage);
    const key = `store-test-${Date.now()}`;
    const hit = () => storage.increment(key, 60_000, 2, 30_000);
    expect(await hit()).toMatchObject({ totalHits: 1, isBlocked: false, timeToExpire: 60 });
    expect(await hit()).toMatchObject({ totalHits: 2, isBlocked: false });
    expect(await hit()).toMatchObject({ totalHits: 3, isBlocked: true, timeToBlockExpire: 30 });
    expect(await redis.pttl(`throttle:${key}`)).toBeGreaterThan(55_000);

    vi.spyOn(redis, "eval").mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect(await hit()).toMatchObject({ totalHits: 0, isBlocked: false });
  });
});
