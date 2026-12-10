import { API_PREFIX, apiErrorSchema } from "@shelfwise/shared";
import request from "supertest";

import { RATE_LIMIT_TIERS } from "../src/rate-limit/rate-limits.js";
import { setup } from "./rate-limit.fixture.js";

describe("rate limits (Redis) · rate budgets", () => {
  const fixture = setup();
  const { nextIp, search } = fixture;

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
    expect((await fixture.redis.keys("throttle:*")).join()).not.toContain(ip);
  });

  it("budgets are per route and per client IP", async () => {
    const ip = nextIp();
    for (let i = 0; i <= RATE_LIMIT_TIERS.search.limit; i++) await search(ip);
    expect((await search(ip)).status).toBe(429);

    // Another route, same client: its own (default) budget.
    const genres = await request(fixture.app.getHttpServer())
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
      request(fixture.app.getHttpServer())
        .post(`${API_PREFIX}/checkout`)
        .set("X-Forwarded-For", ip)
        .send({});
    for (let i = 0; i < RATE_LIMIT_TIERS.checkout.limit; i++) {
      expect((await checkout()).status).not.toBe(429);
    }
    expect((await checkout()).status).toBe(429);
  });
});
