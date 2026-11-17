import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { buildBookDocument, contentHash } from "../src/embeddings/book-document.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { parseQuery } from "../src/modules/search/parse-query.js";
import { searchCacheKey } from "../src/modules/search/search-cache.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { RedisService } from "../src/redis/redis.service.js";
import { testIsbn } from "./setup/isbn.js";

/**
 * `GET /search` end to end: Postgres, pg_trgm, pgvector and the real embedding model.
 * Fixtures use a made-up author so the seed catalog can't interfere.
 */
describe("GET /search (database + model)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().replaceAll("-", "").replace(/\d/g, "").slice(0, 6);
  const authorName = `Qelvin Marrowby${tag}`;
  const authorId = randomUUID();
  const genreId = randomUUID();
  const works = [randomUUID(), randomUUID(), randomUUID()];
  const books = {
    germanCheap: {
      work: 0,
      title: `Frostnacht ${tag}`,
      language: "de",
      price: 1200,
      desc: "Ein Mord im verschneiten Bergdorf.",
    },
    germanPricey: {
      work: 1,
      title: `Eisherz ${tag}`,
      language: "de",
      price: 2400,
      desc: "Eine Kommissarin ermittelt im Winter.",
    },
    english: {
      work: 2,
      title: `Snowbound ${tag}`,
      language: "en",
      price: 1100,
      desc: "A detective in a snowed-in village.",
    },
  } as const;
  const ids = Object.fromEntries(Object.keys(books).map((k) => [k, randomUUID()])) as Record<
    keyof typeof books,
    string
  >;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    const embeddings = app.get(EmbeddingService);
    await prisma.genre.create({ data: { id: genreId, slug: `search-${tag}`, name: "Test" } });
    await prisma.author.create({ data: { id: authorId, slug: `qelvin-${tag}`, name: authorName } });
    await prisma.work.createMany({ data: works.map((id) => ({ id, title: "W" })) });
    for (const [name, b] of Object.entries(books) as [
      keyof typeof books,
      (typeof books)[keyof typeof books],
    ][]) {
      await prisma.product.create({
        data: {
          id: ids[name],
          slug: `search-${tag}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: works[b.work]!,
          genreId,
          title: b.title,
          authorNames: authorName,
          description: b.desc,
          publisher: "Test",
          format: "PAPERBACK",
          language: b.language,
          pages: 250,
          publishedYear: 2015,
          priceCents: b.price,
          stock: 3,
          authors: { create: { authorId, position: 0 } },
        },
      });
      const document = buildBookDocument({
        title: b.title,
        authorNames: authorName,
        tags: [],
        description: b.desc,
      });
      const [vector] = await embeddings.embed([document]);
      // Upsert: the embedding worker (another test file) may have embedded it already.
      await upsertEmbedding(prisma, {
        productId: ids[name],
        vector: vector!,
        model: embeddings.model,
        contentHash: contentHash(document),
      });
    }
  }, 120_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.searchLog.deleteMany({ where: { query: { contains: tag } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const get = async (q: string, extra: Record<string, string> = {}) => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/search")
      .query({ q, ...extra })
      .expect(200);
    return searchResponseSchema.parse(res.body);
  };

  it("applies every constraint, resolves a typo'd author and shows the chips", async () => {
    // No genre word: the fixtures live in a test-only genre, not in "mystery".
    const result = await get(
      `ein Mord im Winter unter 15 Euro auf Deutsch von Qelvin Marowby${tag}`,
    );
    expect(result.items.map((i) => i.id)).toEqual([ids.germanCheap]);
    expect(result.interpreted.author).toMatchObject({ id: authorId, name: authorName });
    expect(result.interpreted.chips.map((c) => c.constraint)).toEqual([
      "price",
      "language",
      "author",
    ]);
    expect(result.interpreted.parsed.hard).toMatchObject({ priceMaxCents: 1500, language: "de" });
  }, 60_000);

  it("removing the price chip brings the pricier book back", async () => {
    const result = await get(`Krimi auf Deutsch von ${authorName} unter 15 Euro`, {
      ignore: "price,genre",
    });
    expect(result.items.map((i) => i.id).sort()).toEqual(
      [ids.germanCheap, ids.germanPricey].sort(),
    );
  }, 60_000);

  it("'like X' resolves the book, leaves its work out and shows it in the interpretation", async () => {
    const result = await get(`books like Frostnacht ${tag} von ${authorName}`);
    expect(result.interpreted.likeBook).toMatchObject({ id: ids.germanCheap });
    expect(result.interpreted.chips[0]).toEqual({
      constraint: "like",
      label: `Like: Frostnacht ${tag}`,
    });
    expect(result.items.map((i) => i.id)).not.toContain(ids.germanCheap);
    expect(result.items.length).toBeGreaterThan(0);
  }, 60_000);

  it("rejects an empty query", async () => {
    await request(app.getHttpServer()).get("/api/v1/search").query({ q: "" }).expect(400);
  });

  it("caches by meaning in Redis, and a book change clears it", async () => {
    const redis = app.get(RedisService);
    const q = `Frostnacht ${tag} unter 15 Euro`;
    const key = searchCacheKey(parseQuery(q), { page: 1, limit: 24 });
    await redis.del(key);
    const first = await get(q);
    expect(await redis.ttl(key)).toBeGreaterThan(0);
    const second = await get(`Frostnacht ${tag}  bis 15€`); // same meaning
    expect(second.items).toEqual(first.items);
    expect(second.searchId).not.toBe(first.searchId);
    await app.get(CacheInvalidationService).invalidate(["books"]);
    expect(await redis.exists(key)).toBe(0);
  }, 60_000);

  it("logs every search and records the first result click", async () => {
    const result = await get(`Eisherz ${tag} von ${authorName}`);
    const searchId = result.searchId;
    const row = await prisma.searchLog.findUniqueOrThrow({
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
      request(app.getHttpServer())
        .post("/api/v1/search/clicks")
        .send({ searchId, productSlug: slug, position });
    await click(first!.slug, 0).expect(204);
    if (second) await click(second.slug, 1).expect(204); // the first click stays
    const after = await prisma.searchLog.findUniqueOrThrow({
      where: { id: searchId },
      select: { clickedId: true },
    });
    expect(after.clickedId).toBe(first!.id);

    await click("not-a-result-slug", 0).expect(404);
    await request(app.getHttpServer())
      .post("/api/v1/search/clicks")
      .send({
        searchId: "00000000-0000-4000-8000-000000000000",
        productSlug: first!.slug,
        position: 0,
      })
      .expect(404);
    await prisma.searchLog.deleteMany({ where: { query: { contains: tag } } });
  }, 60_000);
});
