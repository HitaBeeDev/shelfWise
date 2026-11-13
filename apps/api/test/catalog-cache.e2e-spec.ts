import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cacheTags } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminCatalogService } from "../src/modules/admin/admin-catalog.service.js";
import {
  bookDetailCacheKey,
  GENRES_CACHE,
  similarCacheKey,
} from "../src/modules/products/catalog-cache.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { RedisService } from "../src/redis/redis.service.js";

/** A random ISBN-13 with a correct check digit (the book page validates it). */
function validIsbn(): string {
  const body = `978${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + String((10 - (sum % 10)) % 10);
}

/**
 * ★ Cache-aside for the catalog's public reads (CHECKLIST 16), against Postgres and Redis
 * (database 1, isolated from the other test files).
 * A hit is proven by changing the database behind the cache's back: the response stays
 * the cached one until a write path invalidates its tag.
 */
describe("catalog cache (database, Redis)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let redis: RedisService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const [a, b] = [randomUUID(), randomUUID()];
  const authorId = randomUUID();
  const slug = (id: string) => `cache-${tag}-${id === a ? "a" : "b"}`;

  beforeAll(async () => {
    // Its own Redis database: other test files invalidate the shared `books` tag while
    // they run (sales, restocks, edits), which would drop this file's entries mid-test.
    const env = loadConfig().env;
    const isolated = new RedisService({
      env: { ...env, REDIS_URL: `${env.REDIS_URL.replace(/\/\d*$/, "")}/1` },
    });
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RedisService)
      .useValue(isolated)
      .compile();
    app = module.createNestApplication();
    configureApp(app, env);
    await app.init();
    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    await prisma.genre.create({ data: { id: genreId, slug: `cache-${tag}`, name: "Cache" } });
    await prisma.work.create({ data: { id: workId, title: `Cache work ${tag}` } });
    await prisma.author.create({
      data: { id: authorId, slug: `cache-author-${tag}`, name: `Old Name ${tag}` },
    });
    for (const id of [a, b]) {
      await prisma.product.create({
        data: {
          id,
          slug: slug(id),
          isbn: validIsbn(),
          workId,
          genreId,
          title: `Cache ${tag} ${id === a ? "A" : "B"}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: id === a ? "PAPERBACK" : "HARDCOVER",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock: 3,
          tags: [`cache-${tag}`],
          authors: { create: { authorId, position: 0 } },
        },
      });
    }
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: [a, b] } } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
      await app
        .get(CacheInvalidationService)
        .invalidate([
          cacheTags.books,
          cacheTags.genres,
          cacheTags.book(slug(a)),
          cacheTags.book(slug(b)),
          cacheTags.work(workId),
        ]);
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const price = (id: string, priceCents: number) =>
    prisma.product.update({ where: { id }, data: { priceCents }, select: { id: true } });
  const invalidate = (...tags: string[]) => app.get(CacheInvalidationService).invalidate(tags);
  type Detail = { priceCents: number; work: { title: string } };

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

    const ttl = await redis.ttl(bookDetailCacheKey(slug(a)));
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
    await prisma.work.update({ where: { id: workId }, data: { title: `Renamed ${tag}` } });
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
    await app.get(AdminCatalogService).updateBook(b, { priceCents: 1777 });
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(b)}`)
        .expect(200)
    ).body as Detail;
    expect(fresh.priceCents).toBe(1777);
  });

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
    const similarTtl = await redis.ttl(similarCacheKey(slug(a)));
    expect(similarTtl).toBeGreaterThan(0);
    expect(similarTtl).toBeLessThanOrEqual(600);
    expect(await redis.sismember(`cache:tag:${cacheTags.books}`, similarCacheKey(slug(a)))).toBe(1);

    await invalidate(cacheTags.genres);
    await api().get("/api/v1/genres").expect(200);
    expect(await redis.ttl(GENRES_CACHE.key)).toBeGreaterThan(0);
    expect(await redis.sismember(`cache:tag:${cacheTags.genres}`, GENRES_CACHE.key)).toBe(1);
  });

  it("doesn't cache a 404", async () => {
    await api().get(`/api/v1/books/no-such-${tag}`).expect(404);
    expect(await redis.exists(bookDetailCacheKey(`no-such-${tag}`))).toBe(0);
  });

  it("★ renaming an author (admin) refreshes the cached pages of their books", async () => {
    await api()
      .get(`/api/v1/books/${slug(a)}`)
      .expect(200);
    await app.get(AdminCatalogService).updateAuthor(authorId, { name: `New Name ${tag}` });
    const fresh = (
      await api()
        .get(`/api/v1/books/${slug(a)}`)
        .expect(200)
    ).body as {
      authorNames: string;
      authors: { author: { name: string } }[];
    };
    expect(fresh.authorNames).toBe(`New Name ${tag}`);
    expect(fresh.authors.map((x) => x.author.name)).toEqual([`New Name ${tag}`]);
  });

  it("★ deactivating a book (admin) drops its page, its list entries and its genre count", async () => {
    /** Our genre's active-book count, from the (cached) tree; it's a top-level genre. */
    const genreCount = async () => {
      const tree = (await api().get("/api/v1/genres").expect(200)).body as {
        slug: string;
        bookCount: number;
      }[];
      return tree.find((g) => g.slug === `cache-${tag}`)?.bookCount;
    };
    const q = { genre: `cache-${tag}` };
    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(200); // cached
    const listed = (await api().get("/api/v1/books").query(q).expect(200)).body as {
      items: { slug: string }[];
    };
    expect(listed.items.map((i) => i.slug)).toContain(slug(b));
    await invalidate(cacheTags.genres);
    expect(await genreCount()).toBe(2); // now cached

    await app.get(AdminCatalogService).deactivateBook(b);

    await api()
      .get(`/api/v1/books/${slug(b)}`)
      .expect(404);
    const after = (await api().get("/api/v1/books").query(q).expect(200)).body as typeof listed;
    expect(after.items.map((i) => i.slug)).not.toContain(slug(b));
    expect(await genreCount()).toBe(1);
  });
});
