import { TAG_SET_TTL_SECONDS } from "../../cache/cache-policy.js";
import { ResponseCache } from "../../cache/response-cache.js";
import type { RedisService } from "../../redis/redis.service.js";
import { parseQuery } from "./parse-query.js";
import { withoutIgnored } from "./query-parse/without-ignored.js";
import {
  type CachedSearch,
  SEARCH_CACHE_TTL_SECONDS,
  SearchCache,
  searchCacheKey,
  stableJson,
} from "./search-cache.js";

const paging = { page: 1, limit: 24 };
const key = (q: string, ignore: Parameters<typeof withoutIgnored>[1] = [], p = paging) =>
  searchCacheKey(withoutIgnored(parseQuery(q), ignore), p);

describe("searchCacheKey", () => {
  it("is the same for the same meaning, however it's worded or spaced", () => {
    expect(key("Krimi  unter 15 Euro")).toBe(key(" Krimi unter 15 Euro "));
    expect(key("Krimi unter 15 Euro")).toBe(key("Krimi unter 15€"));
  });

  it("differs when the meaning, the removed chips or the page differ", () => {
    const base = key("Krimi unter 15 Euro");
    expect(key("Krimi unter 12 Euro")).not.toBe(base);
    expect(key("Krimi unter 15 Euro", ["price"])).not.toBe(base);
    expect(key("Krimi unter 15 Euro", [], { page: 2, limit: 24 })).not.toBe(base);
    expect(key("Krimi unter 15 Euro auf Deutsch")).not.toBe(base);
  });

  it("is a prefixed hash: no user text in the Redis key", () => {
    expect(key("by Murakami")).toMatch(/^search:v1:[0-9a-f]{10}:[0-9a-f]{64}$/);
  });

  it("serializes objects independent of key order", () => {
    expect(stableJson({ b: 1, a: [2, { d: 3, c: undefined }] })).toBe(
      stableJson({ a: [2, { d: 3 }], b: 1 }),
    );
  });
});

describe("SearchCache", () => {
  const exec = vi.fn();
  const tx = {
    set: vi.fn(() => tx),
    sadd: vi.fn(() => tx),
    expire: vi.fn(() => tx),
    exec,
  };
  const redis = { isReady: true, get: vi.fn(), multi: vi.fn(() => tx) };
  const cache = new SearchCache(new ResponseCache(redis as unknown as RedisService));
  const value = { query: "q", items: [] } as unknown as CachedSearch;

  beforeEach(() => vi.clearAllMocks());

  it("stores with the short TTL and registers the key under the books tag", async () => {
    await cache.set("search:v1:abc", value);
    expect(tx.set).toHaveBeenCalledWith(
      "search:v1:abc",
      JSON.stringify(value),
      "EX",
      SEARCH_CACHE_TTL_SECONDS,
    );
    expect(tx.sadd).toHaveBeenCalledWith("cache:tag:books", "search:v1:abc");
    // The tag set outlives every entry it lists (ResponseCache), so invalidation finds them.
    expect(tx.expire).toHaveBeenCalledWith("cache:tag:books", TAG_SET_TTL_SECONDS);
    expect(exec).toHaveBeenCalled();
  });

  it("reads back what it stored, and misses cleanly", async () => {
    redis.get.mockResolvedValueOnce(JSON.stringify(value)).mockResolvedValueOnce(null);
    expect(await cache.get("k")).toEqual(value);
    expect(await cache.get("k")).toBeNull();
  });

  it("never fails a search when Redis is down", async () => {
    redis.get.mockRejectedValue(Object.assign(new Error("down"), { code: "ECONNREFUSED" }));
    exec.mockRejectedValue(new Error("down"));
    await expect(cache.get("k")).resolves.toBeNull();
    await expect(cache.set("k", value)).resolves.toBeUndefined();
  });
});
