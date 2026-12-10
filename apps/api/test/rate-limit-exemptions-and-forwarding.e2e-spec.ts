import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";

import { CLIENT_IP_HEADER, INTERNAL_SECRET_HEADER } from "../src/rate-limit/internal-client.js";
import { RATE_LIMIT_TIERS } from "../src/rate-limit/rate-limits.js";

const SECRET = "internal-secret-for-the-rate-limit-e2e-test";

import { setup } from "./rate-limit.fixture.js";

describe("rate limits (Redis) · exemptions and forwarding", () => {
  const fixture = setup(9);
  const { nextIp, search } = fixture;

  it("never limits the Stripe webhook or the health checks", async () => {
    const ip = nextIp();
    const live = await request(fixture.app.getHttpServer())
      .get(`${API_PREFIX}/health`)
      .set("X-Forwarded-For", ip);
    expect(live.status).toBe(200);
    expect(live.headers["x-ratelimit-limit"]).toBeUndefined();

    const webhook = await request(fixture.app.getHttpServer())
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
});
