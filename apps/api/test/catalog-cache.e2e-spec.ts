import { cacheTags } from "@shelfwise/shared";

import { AdminBookEditor } from "../src/modules/admin/catalog/admin-book-editor.service.js";
import { bookDetailCacheKey } from "../src/modules/products/catalog-cache.js";
import { type Detail, setup } from "./catalog-cache.fixture.js";

describe("catalog cache (database, Redis) · book details", () => {
  const fixture = setup();
  const { api, slug, a, price, invalidate, b, workId, tag } = fixture;

  it("★ book page: served from the cache until the book's tag is invalidated", async () => {
    const first = (
      await api()
        .get(`/api/v1/books/${slug(a)}`)
        .expect(200)
    ).body as Detail;
    await price(a, 999); // behind the cache's back
    const cached = (
      await api()
        .get(`/api/v1/books/${slug(a)}`)
        .expect(200)
    ).body as Detail;
    expect(cached.priceCents).toBe(first.priceCents);

    const ttl = await fixture.redis.ttl(bookDetailCacheKey(slug(a)));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(300);

    await invalidate(cacheTags.book(slug(a)));
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(a)}`)
        .expect(200)
    ).body as Detail;
    expect(fresh.priceCents).toBe(999);
  });

  it("book page: its work's tag invalidates it too", async () => {
    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(200);
    await fixture.prisma.work.update({ where: { id: workId }, data: { title: `Renamed ${tag}` } });
    await invalidate(cacheTags.work(workId));
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(b)}`)
        .expect(200)
    ).body as Detail;
    expect(fresh.work.title).toBe(`Renamed ${tag}`);
  });

  it("★ an admin edit (the real write path) refreshes the book page", async () => {
    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(200);
    await fixture.app.get(AdminBookEditor).updateBook(b, { priceCents: 1777 });
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(b)}`)
        .expect(200)
    ).body as Detail;
    expect(fresh.priceCents).toBe(1777);
  });

  it("doesn't cache a 404", async () => {
    await api().get(`/api/v1/books/no-such-${tag}`).expect(404);
    expect(await fixture.redis.exists(bookDetailCacheKey(`no-such-${tag}`))).toBe(0);
  });
});
