import { cacheTags } from "@shelfwise/shared";

import { GENRES_CACHE, similarCacheKey } from "../src/modules/products/catalog-cache.js";
import { setup } from "./catalog-cache.fixture.js";

describe("catalog cache (database, Redis) · catalog lists", () => {
  const fixture = setup(11);
  const { tag, api, price, a, invalidate, slug } = fixture;

  it("★ list: one entry per meaning, dropped with the books tag", async () => {
    const q = { genre: `cache-${tag}`, sort: "price_asc" };
    const first = (await api().get("/api/v1/books").query(q).expect(200)).body as {
      items: { slug: string; priceCents: number }[];
    };
    expect(first.items).toHaveLength(2);
    await price(a, 111);
    // The same meaning, written differently: still the cached answer.
    const same = (
      await api()
        .get("/api/v1/books")
        .query({ sort: "price_asc", page: 1, inStock: "true", genre: `cache-${tag}` })
        .expect(200)
    ).body as typeof first;
    expect(same).toEqual(first);

    await invalidate(cacheTags.books); // what every sale, restock and book edit does
    const fresh = (await api().get("/api/v1/books").query(q).expect(200)).body as typeof first;
    expect(fresh.items.find((i) => i.slug === slug(a))!.priceCents).toBe(111);
  });

  it("similar books and the genre tree are cached with their TTLs and tags", async () => {
    await api()
      .get(`/api/v1/books/${slug(a)}/similar`)
      .expect(200);
    const similarTtl = await fixture.redis.ttl(similarCacheKey(slug(a)));
    expect(similarTtl).toBeGreaterThan(0);
    expect(similarTtl).toBeLessThanOrEqual(600);
    expect(
      await fixture.redis.sismember(`cache:tag:${cacheTags.books}`, similarCacheKey(slug(a))),
    ).toBe(1);

    await invalidate(cacheTags.genres);
    await api().get("/api/v1/genres").expect(200);
    expect(await fixture.redis.ttl(GENRES_CACHE.key)).toBeGreaterThan(0);
    expect(await fixture.redis.sismember(`cache:tag:${cacheTags.genres}`, GENRES_CACHE.key)).toBe(
      1,
    );
  });
});
