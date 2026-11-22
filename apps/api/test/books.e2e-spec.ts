import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  bookDetailSchema,
  bookListResponseSchema,
  catalogFacetsResponseSchema,
  similarBooksResponseSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { ProductsService } from "../src/modules/products/products.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Real HTTP validation, Prisma filters and Postgres ordering on isolated fixtures. */
describe("GET /books (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `catalog-test-${randomUUID()}`;
  const authorId = randomUUID();
  const parentId = randomUUID();
  const childId = randomUUID();
  const workId = randomUUID();
  const ids = Array.from({ length: 4 }, () => randomUUID()).sort();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: parentId, slug: key, name: "Test parent" } });
    await prisma.genre.create({
      data: { id: childId, slug: `${key}-child`, name: "Test child", parentId },
    });
    await prisma.author.create({ data: { id: authorId, slug: key, name: "Test Author" } });
    await prisma.work.create({ data: { id: workId, title: "Test Work" } });
    for (let i = 0; i < ids.length; i++) {
      await prisma.product.create({
        data: {
          id: ids[i],
          slug: `${key}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId: i === 0 ? parentId : childId,
          title: `Test ${i}`,
          description: "Private catalog test fixture",
          // CHECKLIST 25.4 filters: 0 = Test, ab 8, signed; 1 = its own publisher, adult,
          // illustrated (a special edition).
          publisher: i === 1 ? `Ümlaut ${key}` : "Test",
          readingAgeMin: i === 0 ? 8 : null,
          editionFeatures: i === 0 ? ["signed"] : i === 1 ? ["illustrated"] : [],
          format: i === 0 ? "PAPERBACK" : "HARDCOVER",
          language: i === 0 ? "en" : "de",
          pages: 100 + i * 100,
          publishedYear: 2000 + i,
          priceCents: 1000 + i * 100,
          stock: i === 2 ? 0 : 1,
          isActive: i !== 3,
          tags: i === 0 ? ["winter"] : [],
          ratingAvg: i === 0 ? 4.5 : 3,
          ratingCount: i === 0 ? 10 : 20,
          authorNames: "Test Author",
          authors: { create: { authorId, position: 0 } },
          ...(i === 0 && {
            images: {
              create: {
                url: "https://example.com/cover.jpg",
                alt: "Cover",
                publicId: key,
                position: 0,
              },
            },
          }),
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.genre.deleteMany({ where: { id: childId } });
      await prisma.genre.deleteMany({ where: { id: parentId } });
    }
    await app?.close();
  });

  async function list(query: Record<string, string | number> = {}) {
    const response = await request(app.getHttpServer())
      .get("/api/v1/books")
      .query({ author: key, ...query })
      .expect(200);
    return bookListResponseSchema.parse(response.body);
  }

  it("hides inactive and unavailable editions by default and returns custom covers", async () => {
    const result = await list();
    expect(result.items.map((p) => p.id)).toEqual([ids[1], ids[0]]);
    expect(result.items[1]?.coverUrl).toBe("https://example.com/cover.jpg");
    expect(result.items[0]?.coverUrl).toBeNull();
    expect(result.pageInfo.totalItems).toBe(2);
    expect((await list({ inStock: "false" })).pageInfo.totalItems).toBe(3);
  });

  it.each([
    ["genre", key, [0, 1]],
    ["genre", `${key}-child`, [1]],
    ["genre", "missing-genre", []],
    ["author", "missing-author", []],
    ["priceMinCents", 1100, [1]],
    ["priceMaxCents", 1000, [0]],
    ["format", "PAPERBACK", [0]],
    ["language", "de", [1]],
    ["pagesMin", 200, [1]],
    ["pagesMax", 100, [0]],
    ["publishedAfter", 2001, [1]],
    ["publishedBefore", 2000, [0]],
    ["tag", "winter", [0]],
    ["ratingMin", 4.5, [0]],
    ["publisher", "test", [0]],
    ["publisher", `ümlaut ${key}`, [1]],
    ["publisher", "Tes", []],
    ["age", "6-8", [0]],
    ["age", "9-11", []],
    ["edition", "signed", [0]],
    ["edition", "special", [1]],
  ])("filters %s=%s", async (field, value, expected) => {
    const result = await list({ [field]: value });
    expect(result.items.map((p) => p.id).sort()).toEqual(expected.map((i) => ids[i]).sort());
  });

  it("combines filters with inclusive boundaries", async () => {
    const result = await list({
      genre: key,
      priceMinCents: 1000,
      priceMaxCents: 1000,
      pagesMin: 100,
      pagesMax: 100,
      publishedAfter: 2000,
      publishedBefore: 2000,
      format: "PAPERBACK",
      language: "en",
      tag: "winter",
      ratingMin: 4.5,
    });
    expect(result.items.map((p) => p.id)).toEqual([ids[0]]);
    expect((await list({ priceMinCents: 1200, priceMaxCents: 1000 })).items).toEqual([]);
  });

  it.each([
    ["relevance", [1, 2, 0]],
    ["price_asc", [0, 1, 2]],
    ["price_desc", [2, 1, 0]],
    ["newest", [2, 1, 0]],
    ["rating", [0, 1, 2]],
  ])("sorts %s with stable pagination", async (sort, expected) => {
    const actual: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const result = await list({ sort, inStock: "false", page, limit: 1 });
      expect(result.pageInfo).toEqual({ page, limit: 1, totalItems: 3, totalPages: 3 });
      actual.push(...result.items.map((p) => p.id));
    }
    expect(actual).toEqual(expected.map((i) => ids[i]));
    expect((await list({ page: 999999, limit: 1 })).items).toEqual([]);
  });

  it.each([
    { page: 0 },
    { limit: 101 },
    { priceMinCents: -1 },
    { ratingMin: 6 },
    { inStock: "no" },
    { sort: "unknown" },
    { language: "fr" },
    { pagesMin: 1.5 },
    { age: "8-12" },
    { edition: "first" },
    { publisher: " " },
  ])("rejects invalid query %j", async (query) => {
    await request(app.getHttpServer()).get("/api/v1/books").query(query).expect(400);
  });

  it("★ lists the genre's publishers and authors with in-stock counts (CHECKLIST 25.4)", async () => {
    const facets = async (genre: string) => {
      const response = await request(app.getHttpServer())
        .get("/api/v1/books/facets")
        .query({ genre })
        .expect(200);
      return catalogFacetsResponseSchema.parse(response.body);
    };
    // The parent genre takes its child's books; sold-out and inactive editions don't count.
    expect(await facets(key)).toEqual({
      publishers: [
        { name: "Test", count: 1 },
        { name: `Ümlaut ${key}`, count: 1 },
      ],
      authors: [{ slug: key, name: "Test Author", count: 2 }],
    });
    expect(await facets(`${key}-child`)).toEqual({
      publishers: [{ name: `Ümlaut ${key}`, count: 1 }],
      authors: [{ slug: key, name: "Test Author", count: 1 }],
    });
    expect(await facets("missing-genre")).toEqual({ publishers: [], authors: [] });
  });

  describe("GET /books/:slug", () => {
    // First in this block: the API caches book pages, and this one changes the data.
    it("★ shows the work's awards and the edition's review quotes, and the database keeps them lists (CHECKLIST 25.1)", async () => {
      const awards = [{ name: "Hugo Award for Best Novel", result: "won", year: 1986 }];
      const reviews = [{ quote: "Gripping.", source: "The Guardian", url: null }];
      await prisma.work.update({ where: { id: workId }, data: { awards } });
      await prisma.product.update({ where: { id: ids[0] }, data: { editorialReviews: reviews } });
      try {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/books/${key}-0`)
          .expect(200);
        const book = bookDetailSchema.parse(response.body);
        expect(book.awards).toEqual(awards);
        expect(book.editorialReviews).toEqual(reviews);
        await expect(
          prisma.work.update({ where: { id: workId }, data: { awards: { name: "x" } } }),
        ).rejects.toThrow();
        await expect(
          prisma.product.update({ where: { id: ids[0] }, data: { editorialReviews: "great" } }),
        ).rejects.toThrow();
      } finally {
        await prisma.work.update({ where: { id: workId }, data: { awards: [] } });
        await prisma.product.update({ where: { id: ids[0] }, data: { editorialReviews: [] } });
      }
    });

    it("returns the edition with authors, genre, cover, rating and other active editions", async () => {
      const response = await request(app.getHttpServer()).get(`/api/v1/books/${key}-0`).expect(200);
      const book = bookDetailSchema.parse(response.body);
      expect(book).toMatchObject({
        id: ids[0],
        coverUrl: "https://example.com/cover.jpg",
        genre: { id: parentId, slug: key },
        authors: [
          { author: { id: authorId, slug: key, name: "Test Author" }, role: "AUTHOR", position: 0 },
        ],
        ratingAvg: 4.5,
        ratingCount: 10,
        work: { id: workId, title: "Test Work" },
      });
      // Out-of-stock editions are listed; the inactive one and this one are not.
      expect(book.otherEditions.map((e) => e.id).sort()).toEqual([ids[1], ids[2]].sort());
      expect(response.body).not.toHaveProperty("isActive");
      expect(response.body).not.toHaveProperty("searchVector");
    });

    it("★ says where to read it free, or null (CHECKLIST 25.1)", async () => {
      const url = "https://archive.org/details/testbook0000test";
      // An edition no earlier test has fetched: the API caches book pages.
      await prisma.product.update({
        where: { id: ids[2] },
        data: { readOnlineAccess: "borrow", readOnlineUrl: url },
      });
      try {
        const withCopy = await request(app.getHttpServer())
          .get(`/api/v1/books/${key}-2`)
          .expect(200);
        expect(bookDetailSchema.parse(withCopy.body).readOnline).toEqual({ access: "borrow", url });
        const without = await request(app.getHttpServer())
          .get(`/api/v1/books/${key}-1`)
          .expect(200);
        expect(bookDetailSchema.parse(without.body).readOnline).toBeNull();
        // The database refuses a link that isn't an Internet Archive page, or half a value.
        await expect(
          prisma.product.update({
            where: { id: ids[1] },
            data: { readOnlineAccess: "full", readOnlineUrl: "http://evil.example/x" },
          }),
        ).rejects.toThrow();
        await expect(
          prisma.product.update({ where: { id: ids[1] }, data: { readOnlineAccess: "full" } }),
        ).rejects.toThrow();
      } finally {
        await prisma.product.update({
          where: { id: ids[2] },
          data: { readOnlineAccess: null, readOnlineUrl: null },
        });
      }
    });

    it.each([`${key}-3`, "missing-book"])("404s for %s", async (slug) => {
      await request(app.getHttpServer()).get(`/api/v1/books/${slug}`).expect(404);
    });
  });

  describe("GET /books/:slug/similar", () => {
    const genreId = randomUUID();
    const [t1, t2] = [`${key}-a`, `${key}-b`];
    const works = Array.from({ length: 7 }, () => randomUUID());
    // name: [work, own genre?, tags, stock, active, rating]
    const fixtures = {
      base: [0, true, [t1, t2], 1, true, 0],
      sameWork: [0, true, [t1, t2], 1, true, 5],
      bestMatch: [1, true, [t1, t2], 1, true, 0],
      otherGenreOneTag: [2, false, [t1], 1, true, 5],
      soldOut: [3, true, [t1, t2], 0, true, 5],
      inactive: [4, true, [t1, t2], 1, false, 5],
      pairHigh: [5, true, [t1], 1, true, 4],
      pairLow: [5, true, [t1], 1, true, 2],
      unrelated: [6, false, [], 1, true, 5],
    } as const;
    const productIds = Object.fromEntries(
      Object.keys(fixtures).map((name) => [name, randomUUID()]),
    ) as Record<keyof typeof fixtures, string>;

    beforeAll(async () => {
      await prisma.genre.create({ data: { id: genreId, slug: `${key}-sim`, name: "Sim" } });
      await prisma.work.createMany({ data: works.map((id) => ({ id, title: "Sim work" })) });
      for (const [name, [work, ownGenre, tags, stock, isActive, rating]] of Object.entries(
        fixtures,
      )) {
        await prisma.product.create({
          data: {
            id: productIds[name as keyof typeof fixtures],
            slug: `${key}-sim-${name.toLowerCase()}`,
            isbn: testIsbn(),
            workId: works[work]!,
            genreId: ownGenre ? genreId : childId,
            title: name,
            description: "Private similar-books fixture",
            publisher: "Test",
            format: "PAPERBACK",
            language: "en",
            pages: 100,
            publishedYear: 2000,
            priceCents: 1000,
            stock,
            isActive,
            tags: [...tags],
            ratingAvg: rating,
          },
        });
      }
    });

    afterAll(async () => {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(productIds) } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    });

    it("ranks by genre and shared tags, one buyable edition per other work", async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/books/${key}-sim-base/similar`)
        .expect(200);
      const { items } = similarBooksResponseSchema.parse(response.body);
      expect(items.map((p) => p.id)).toEqual([
        productIds.bestMatch,
        productIds.pairHigh,
        productIds.otherGenreOneTag,
      ]);
    });

    it("puts embedding neighbours first (above the floor), then fills by genre and tags", async () => {
      const model = app.get(EmbeddingService).model;
      /** Unit vector on private axis 340, tilted toward 341: real books stay far away. */
      const vec = (tilt: number) => {
        const v = Array.from({ length: 384 }, () => 0);
        v[340] = Math.cos(tilt);
        v[341] = Math.sin(tilt);
        return v;
      };
      const embedded = {
        base: vec(0),
        unrelated: vec(0.3), // 0.96: nearest, though it shares neither genre nor tags
        pairLow: vec(0.5), // 0.88: its work's only embedded edition
        otherGenreOneTag: vec(1.2), // 0.36: below the floor, comes back via tags
      };
      for (const [name, vector] of Object.entries(embedded)) {
        await upsertEmbedding(prisma, {
          productId: productIds[name as keyof typeof fixtures],
          vector,
          model,
          contentHash: "0".repeat(64),
        });
      }
      try {
        // The service, not HTTP: the test above already cached this book's answer.
        const { items } = await app.get(ProductsService).similar(`${key}-sim-base`);
        expect(items.map((p) => p.id)).toEqual([
          productIds.unrelated,
          productIds.pairLow,
          productIds.bestMatch,
          productIds.otherGenreOneTag,
        ]);
      } finally {
        await prisma.productEmbedding.deleteMany({
          where: {
            productId: {
              in: Object.keys(embedded).map((n) => productIds[n as keyof typeof fixtures]),
            },
          },
        });
      }
    });

    it.each([`${key}-sim-inactive`, "missing-book"])("404s for %s", async (slug) => {
      await request(app.getHttpServer()).get(`/api/v1/books/${slug}/similar`).expect(404);
    });
  });
});
