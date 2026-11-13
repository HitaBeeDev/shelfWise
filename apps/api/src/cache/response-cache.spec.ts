import { z } from "zod";

import type { RedisService } from "../redis/redis.service.js";
import {
  MAX_ENTRY_TTL_SECONDS,
  ResponseCache,
  schemaFingerprint,
  TAG_SET_TTL_SECONDS,
} from "./response-cache.js";

describe("ResponseCache", () => {
  const exec = vi.fn();
  const tx = { set: vi.fn(() => tx), sadd: vi.fn(() => tx), expire: vi.fn(() => tx), exec };
  const redis = { get: vi.fn(), multi: vi.fn(() => tx) };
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
