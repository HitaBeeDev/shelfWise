import type { RedisService } from "../redis/redis.service.js";
import { MAX_ENTRY_TTL_SECONDS, TAG_SET_TTL_SECONDS } from "./cache-policy.js";
import { ResponseCache } from "./response-cache.js";

describe("ResponseCache", () => {
  const exec = vi.fn();
  const tx = { set: vi.fn(() => tx), sadd: vi.fn(() => tx), expire: vi.fn(() => tx), exec };
  const redis = { isReady: true, get: vi.fn(), multi: vi.fn(() => tx) };
  const cache = new ResponseCache(redis as unknown as RedisService);

  beforeEach(() => {
    vi.clearAllMocks();
    exec.mockResolvedValue([]);
  });

  it("★ loads on a miss and stores with its TTL, listed under each tag, tag sets outliving it", async () => {
    redis.get.mockResolvedValueOnce(null);
    const load = vi.fn().mockResolvedValue({ a: 1 });
    expect(
      await cache.wrap(
        "k",
        { ttlSeconds: 300, tags: (v: { a: number }) => [`book:${v.a}`, "books"] },
        load,
      ),
    ).toEqual({ a: 1 });
    expect(tx.set).toHaveBeenCalledWith("k", '{"a":1}', "EX", 300);
    for (const tag of ["book:1", "books"]) {
      expect(tx.sadd).toHaveBeenCalledWith(`cache:tag:${tag}`, "k");
      expect(tx.expire).toHaveBeenCalledWith(`cache:tag:${tag}`, TAG_SET_TTL_SECONDS);
    }
    expect(TAG_SET_TTL_SECONDS).toBeGreaterThan(MAX_ENTRY_TTL_SECONDS);
  });

  it("serves a hit without loading", async () => {
    redis.get.mockResolvedValueOnce('{"a":2}');
    const load = vi.fn();
    expect(await cache.wrap("k", { ttlSeconds: 60, tags: [] }, load)).toEqual({ a: 2 });
    expect(load).not.toHaveBeenCalled();
  });

  it("doesn't cache a failed load (a 404 stays a 404 and is looked up again)", async () => {
    redis.get.mockResolvedValueOnce(null);
    await expect(
      cache.wrap("k", { ttlSeconds: 60, tags: [] }, () => Promise.reject(new Error("404"))),
    ).rejects.toThrow("404");
    expect(tx.set).not.toHaveBeenCalled();
  });

  it("★ serves from the database when Redis is down", async () => {
    redis.get.mockRejectedValueOnce(Object.assign(new Error("down"), { code: "ECONNREFUSED" }));
    exec.mockRejectedValueOnce(new Error("down"));
    expect(
      await cache.wrap("k", { ttlSeconds: 60, tags: ["books"] }, () => Promise.resolve(7)),
    ).toBe(7);
  });

  it("★ skips Redis without waiting while it is disconnected, counted as an error", async () => {
    const down = { isReady: false, get: vi.fn(), multi: vi.fn() };
    const offline = new ResponseCache(down as unknown as RedisService);
    expect(
      await offline.wrap("cache:v1:book:f:x", { ttlSeconds: 60, tags: [] }, () =>
        Promise.resolve(7),
      ),
    ).toBe(7);
    expect(down.get).not.toHaveBeenCalled();
    expect(down.multi).not.toHaveBeenCalled();
    expect(offline.snapshot().get("book")).toEqual({ hits: 0, misses: 1, errors: 1 });
  });

  it("refuses an entry without a TTL or longer than the cap", async () => {
    await expect(cache.set("k", 1, { ttlSeconds: 0, tags: [] })).rejects.toThrow("must be 1..");
    await expect(
      cache.set("k", 1, { ttlSeconds: MAX_ENTRY_TTL_SECONDS + 1, tags: [] }),
    ).rejects.toThrow("must be 1..");
  });
});
