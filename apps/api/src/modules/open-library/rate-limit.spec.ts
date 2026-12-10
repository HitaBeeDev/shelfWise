import type { AppConfig } from "../../config/config.module.js";
import type { RedisService } from "../../redis/redis.service.js";
import { retryAfterMs } from "./client/fetch-once.js";
import { OpenLibraryBusyError } from "./open-library-errors.js";
import {
  ANONYMOUS_INTERVAL_MS,
  IDENTIFIED_INTERVAL_MS,
  OpenLibraryRateLimiter,
} from "./rate-limit.js";

const redisDown = { isReady: false } as RedisService;
const config = (email?: string) => ({ env: { OPEN_LIBRARY_CONTACT_EMAIL: email } }) as AppConfig;

describe("OpenLibraryRateLimiter", () => {
  beforeEach(() => vi.useFakeTimers({ now: 0 }));
  afterEach(() => vi.useRealTimers());

  it("spaces requests under 3/s identified and 1/s anonymous", () => {
    expect(new OpenLibraryRateLimiter(redisDown, config("a@b.de")).intervalMs).toBe(
      IDENTIFIED_INTERVAL_MS,
    );
    expect(IDENTIFIED_INTERVAL_MS).toBeGreaterThan(1000 / 3);
    expect(new OpenLibraryRateLimiter(redisDown, config()).intervalMs).toBe(ANONYMOUS_INTERVAL_MS);
  });

  it("without Redis, still spaces this process's requests and refuses a long queue", async () => {
    const limiter = new OpenLibraryRateLimiter(redisDown, config());
    const order: number[] = [];
    const a = limiter.acquire(2_500).then(() => order.push(Date.now()));
    const b = limiter.acquire(2_500).then(() => order.push(Date.now()));
    const c = limiter.acquire(2_500).then(() => order.push(Date.now()));
    await vi.advanceTimersByTimeAsync(3_000);
    await Promise.all([a, b, c]);
    expect(order).toEqual([0, 1_000, 2_000]);
    // Now at 3 s: this one goes at once, the next would wait 1 s, longer than it may.
    await limiter.acquire(500);
    await expect(limiter.acquire(500)).rejects.toBeInstanceOf(OpenLibraryBusyError);
  });

  it("honours a cool-down", async () => {
    const limiter = new OpenLibraryRateLimiter(redisDown, config("a@b.de"));
    await limiter.coolDown(10_000);
    await expect(limiter.acquire(3_000)).rejects.toBeInstanceOf(OpenLibraryBusyError);
  });

  it("books slots through Redis when it's there", async () => {
    const evalFn = vi.fn().mockResolvedValue(0);
    const limiter = new OpenLibraryRateLimiter(
      { isReady: true, eval: evalFn } as unknown as RedisService,
      config("a@b.de"),
    );
    await limiter.acquire();
    expect(evalFn).toHaveBeenCalledWith(
      expect.stringContaining("redis.call('TIME')"),
      2,
      "openlibrary:v1:next-slot",
      "openlibrary:v1:cool-down",
      IDENTIFIED_INTERVAL_MS,
      3_000,
    );
    evalFn.mockResolvedValueOnce(-1);
    await expect(limiter.acquire()).rejects.toBeInstanceOf(OpenLibraryBusyError);
  });
});

describe("retryAfterMs", () => {
  it("reads seconds and HTTP dates", () => {
    expect(retryAfterMs("3")).toBe(3_000);
    expect(retryAfterMs("Thu, 03 Dec 2026 12:00:05 GMT", Date.parse("2026-12-03T12:00:00Z"))).toBe(
      5_000,
    );
    expect(retryAfterMs(null)).toBeUndefined();
    expect(retryAfterMs("soon")).toBeUndefined();
  });
});
