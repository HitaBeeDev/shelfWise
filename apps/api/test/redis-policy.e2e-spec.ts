import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cacheTags } from "@shelfwise/shared";

import { AppModule } from "../src/app.module.js";
import { redisTagKey } from "../src/cache/cache-invalidation.service.js";
import { SEARCH_CACHE_TTL_SECONDS, SearchCache } from "../src/modules/search/search-cache.js";
import { EvictionPolicyCheck } from "../src/redis/eviction-policy.js";
import { RedisService } from "../src/redis/redis.service.js";

/**
 * ★ BullMQ needs `noeviction`, and under it every cache key must expire (CHECKLIST 15),
 * against the local Redis (Homebrew's default policy is noeviction, like production must be).
 */
describe("Redis policy (Redis)", () => {
  let app: INestApplicationContext;
  let redis: RedisService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = await module.init();
    redis = app.get(RedisService);
  }, 60_000);

  afterAll(async () => {
    await app?.close();
  });

  it("★ reads the eviction policy from the server and accepts noeviction", async () => {
    expect(await app.get(EvictionPolicyCheck).check()).toEqual({ ok: true, policy: "noeviction" });
  });

  it("★ a cached search and its tag set both expire", async () => {
    const key = `search:test:${randomUUID()}`;
    await app.get(SearchCache).set(key, { items: [], total: 0 } as never);
    try {
      const ttl = await redis.ttl(key);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(SEARCH_CACHE_TTL_SECONDS);
      expect(await redis.ttl(redisTagKey(cacheTags.books))).toBeGreaterThan(0);
    } finally {
      await redis.del(key);
    }
  });
});
