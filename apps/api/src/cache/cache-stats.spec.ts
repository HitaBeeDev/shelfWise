import { RedisService } from "../redis/redis.service.js";
import { formatStats, keyFamily } from "./cache-stats.js";
import { ResponseCache } from "./response-cache.js";

describe("cache counters", () => {
  it("group keys by the response they cache", () => {
    expect(keyFamily("cache:v1:book:0123456789:dune")).toBe("book");
    expect(keyFamily("cache:v1:books:0123456789:abc")).toBe("books");
    expect(keyFamily("cache:v1:genres:0123456789")).toBe("genres");
    expect(keyFamily("search:v1:0123456789:abc")).toBe("search");
  });

  it("★ count hits, misses and Redis errors per response, and reset when logged", async () => {
    const redis = {
      isReady: true,
      get: vi
        .fn()
        .mockResolvedValueOnce('{"a":1}')
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce('{"a":1}')
        .mockRejectedValueOnce(new Error("down")),
    };
    const cache = new ResponseCache(redis as unknown as RedisService);
    await cache.get("cache:v1:book:f:dune");
    await cache.get("cache:v1:book:f:emma");
    await cache.get("cache:v1:book:f:dune");
    await cache.get("search:v1:f:x");
    expect(Object.fromEntries(cache.snapshot())).toEqual({
      book: { hits: 2, misses: 1, errors: 0 },
      search: { hits: 0, misses: 1, errors: 1 },
    });
    expect(formatStats(cache.snapshot())).toBe(
      "book 2/1 (67% hits), search 0/1 (0% hits, 1 errors)",
    );
    cache.logStats();
    expect(cache.snapshot().size).toBe(0);
  });

  it("logs nothing without traffic", () => {
    expect(formatStats(new Map())).toBe("");
  });
});
