import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { Prisma } from "../src/generated/prisma/client.js";
import { hardFilterSql, hardViolations } from "../src/modules/search/hard-filters.js";
import { parseQuery } from "../src/modules/search/parse-query.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/**
 * Hard constraints in real SQL: one book exactly on every limit, one book just over each.
 * The SQL and hardViolations() must agree on every one of them.
 */
describe("hard filters (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `hard-${randomUUID().slice(0, 8)}`;
  const parentId = randomUUID();
  const childId = randomUUID();
  const otherGenreId = randomUUID();
  const authorId = randomUUID();
  const otherAuthorId = randomUUID();
  const workId = randomUUID();
  const otherWorkId = randomUUID();
  const base = {
    priceCents: 1500,
    pages: 200,
    language: "de",
    stock: 1,
    isActive: true,
    genreId: childId,
    authorId,
  };
  /** name → how it differs from the book on every limit. */
  const books: Record<string, Partial<typeof base>> = {
    onEveryLimit: {},
    euro16: { priceCents: 1600 },
    oneCentOver: { priceCents: 1501 },
    pages250: { pages: 250 },
    pages201: { pages: 201 },
    english: { language: "en" },
    soldOut: { stock: 0 },
    inactive: { isActive: false },
    otherGenre: { genreId: otherGenreId },
    otherAuthor: { authorId: otherAuthorId },
  };
  const ids = Object.fromEntries(Object.keys(books).map((n) => [n, randomUUID()]));
  const query = parseQuery("Krimi unter 15 Euro, unter 200 Seiten, auf Deutsch");

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    // A real "mystery" parent would collide with the seed: the filter is given this slug.
    await prisma.genre.create({ data: { id: parentId, slug: key, name: "Test parent" } });
    await prisma.genre.create({
      data: { id: childId, slug: `${key}-child`, name: "Child", parentId },
    });
    await prisma.genre.create({ data: { id: otherGenreId, slug: `${key}-other`, name: "Other" } });
    await prisma.author.createMany({
      data: [
        { id: authorId, slug: key, name: "A" },
        { id: otherAuthorId, slug: `${key}-b`, name: "B" },
      ],
    });
    await prisma.work.createMany({
      data: [
        { id: workId, title: "W" },
        { id: otherWorkId, title: "W2" },
      ],
    });
    for (const [name, diff] of Object.entries(books)) {
      const b = { ...base, ...diff };
      await prisma.product.create({
        data: {
          id: ids[name]!,
          slug: `${key}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: name === "onEveryLimit" ? workId : otherWorkId,
          genreId: b.genreId,
          title: name,
          description: "Private hard-filter fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: b.language,
          pages: b.pages,
          publishedYear: 2016,
          priceCents: b.priceCents,
          stock: b.stock,
          isActive: b.isActive,
          authors: { create: { authorId: b.authorId, position: 0 } },
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: { in: [workId, otherWorkId] } } });
      await prisma.author.deleteMany({ where: { id: { in: [authorId, otherAuthorId] } } });
      await prisma.genre.deleteMany({ where: { id: { in: [childId, otherGenreId] } } });
      await prisma.genre.deleteMany({ where: { id: parentId } });
    }
    await app?.close();
  });

  const hard = { ...query.hard, genre: key };

  async function matching(ctx: Parameters<typeof hardFilterSql>[1] = {}) {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id::text FROM products p
      WHERE ${hardFilterSql(hard, ctx)} AND p.id IN (${Prisma.join(Object.values(ids).map((id) => Prisma.sql`${id}::uuid`))})`;
    return rows.map((r) => r.id);
  }

  it("returns only the book on every limit: never €16, 250 pages, English, sold out …", async () => {
    expect(query.hard).toMatchObject({ priceMaxCents: 1500, pagesMax: 200, language: "de" });
    expect(await matching({ authorId })).toEqual([ids.onEveryLimit]);
  });

  it("never returns the 'like X' work, even when it's the only match", async () => {
    expect(await matching({ authorId, excludeWorkIds: [workId] })).toEqual([]);
  });

  it("agrees with hardViolations() on every book", async () => {
    const rows = await prisma.product.findMany({
      where: { id: { in: Object.values(ids) } },
      select: {
        id: true,
        isActive: true,
        stock: true,
        priceCents: true,
        pages: true,
        language: true,
        publishedYear: true,
        format: true,
        workId: true,
        genre: { select: { slug: true, parent: { select: { slug: true } } } },
        authors: { select: { authorId: true } },
      },
    });
    const inSql = new Set(await matching({ authorId }));
    for (const row of rows) {
      const violations = hardViolations(
        {
          ...row,
          genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
          authorIds: row.authors.map((a) => a.authorId),
        },
        hard,
        { authorId },
      );
      expect({ id: row.id, shown: inSql.has(row.id) }).toEqual({
        id: row.id,
        shown: violations.length === 0,
      });
    }
  });
});
