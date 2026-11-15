import { z } from "zod";

import type { RedisService } from "../redis/redis.service.js";
import {
  formatStats,
  keyFamily,
  MAX_ENTRY_TTL_SECONDS,
  ResponseCache,
  schemaFingerprint,
  TAG_SET_TTL_SECONDS,
} from "./response-cache.js";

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

describe("schemaFingerprint", () => {
  it("★ changes when a response's shape changes, and only then", () => {
    const v1 = z.object({ slug: z.string(), priceCents: z.number().int() });
    expect(schemaFingerprint(v1)).toBe(
      schemaFingerprint(z.object({ slug: z.string(), priceCents: z.number().int() })),
    );
    expect(schemaFingerprint(v1)).not.toBe(
      schemaFingerprint(v1.extend({ stock: z.number().int() })), // a new field
    );
    expect(schemaFingerprint(v1)).not.toBe(
      schemaFingerprint(z.object({ slug: z.string(), priceCents: z.string() })), // a new type
    );
    expect(schemaFingerprint(v1)).toMatch(/^[0-9a-f]{10}$/);
  });
});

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
