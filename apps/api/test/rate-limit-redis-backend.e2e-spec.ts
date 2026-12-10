import { RedisThrottlerStorage } from "../src/rate-limit/redis-throttler.storage.js";
import { setup } from "./rate-limit.fixture.js";

describe("rate limits (Redis) · redis backend", () => {
  const fixture = setup(10);

  it("the store: fixed window, blocked past the limit, and lets requests through when Redis fails", async () => {
    const storage = fixture.app.get(RedisThrottlerStorage);
    const key = `store-test-${Date.now()}`;
    const hit = () => storage.increment(key, 60_000, 2, 30_000);
    expect(await hit()).toMatchObject({ totalHits: 1, isBlocked: false, timeToExpire: 60 });
    expect(await hit()).toMatchObject({ totalHits: 2, isBlocked: false });
    expect(await hit()).toMatchObject({ totalHits: 3, isBlocked: true, timeToBlockExpire: 30 });
    expect(await fixture.redis.pttl(`throttle:${key}`)).toBeGreaterThan(55_000);

    vi.spyOn(fixture.redis, "eval").mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect(await hit()).toMatchObject({ totalHits: 0, isBlocked: false });
  });
});
