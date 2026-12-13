import request from "supertest";

import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { parseQuery } from "../src/modules/search/parse-query.js";
import { searchCacheKey } from "../src/modules/search/search-cache.js";
import { RedisService } from "../src/redis/redis.service.js";
import { setup } from "./search.fixture.js";

describe("GET /search (database + model) · cache and telemetry", () => {
  const fixture = setup();
  const { tag, get, authorName } = fixture;

  it("caches by meaning in Redis, and a book change clears it", async () => {
    const redis = fixture.app.get(RedisService);
    const q = `Frostnacht ${tag} unter 15 Euro`;
    const key = searchCacheKey(parseQuery(q), { page: 1, limit: 24 });
    await redis.del(key);
    const first = await get(q);
    expect(await redis.ttl(key)).toBeGreaterThan(0);
    const second = await get(`Frostnacht ${tag}  unter 15€`); // same meaning
    expect(second.items).toEqual(first.items);
    expect(second.searchId).not.toBe(first.searchId);
    await fixture.app.get(CacheInvalidationService).invalidate(["books"]);
    expect(await redis.exists(key)).toBe(0);
  }, 60_000);

  it("logs every search and records the first result click", async () => {
    const result = await get(`Eisherz ${tag} von ${authorName}`);
    const searchId = result.searchId;
    const row = await fixture.prisma.searchLog.findUniqueOrThrow({
      where: { id: searchId },
      select: { query: true, resultIds: true, clickedId: true, latencyMs: true },
    });
    expect(row).toMatchObject({
      query: `Eisherz ${tag} von ${authorName}`,
      resultIds: result.items.map((i) => i.id),
      clickedId: null,
    });
    expect(row.latencyMs).toBeGreaterThanOrEqual(0);

    const [first, second] = result.items;
    const click = (slug: string, position: number) =>
      request(fixture.app.getHttpServer())
        .post("/api/v1/search/clicks")
        .send({ searchId, productSlug: slug, position });
    await click(first!.slug, 0).expect(204);
    if (second) await click(second.slug, 1).expect(204); // the first click stays
    const after = await fixture.prisma.searchLog.findUniqueOrThrow({
      where: { id: searchId },
      select: { clickedId: true },
    });
    expect(after.clickedId).toBe(first!.id);

    await click("not-a-result-slug", 0).expect(404);
    await request(fixture.app.getHttpServer())
      .post("/api/v1/search/clicks")
      .send({
        searchId: "00000000-0000-4000-8000-000000000000",
        productSlug: first!.slug,
        position: 0,
      })
      .expect(404);
    await fixture.prisma.searchLog.deleteMany({ where: { query: { contains: tag } } });
  }, 60_000);
});
