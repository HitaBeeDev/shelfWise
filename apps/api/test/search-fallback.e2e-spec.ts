import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PopularBooksService } from "../src/modules/search/popular-books.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** The zero-result fallback drops genre, never price or language. */
describe("zero-result fallback (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let popular: PopularBooksService;
  const key = `fb-${randomUUID().slice(0, 8)}`;
  const [genreA, genreB] = [randomUUID(), randomUUID()];
  const authorId = randomUUID();
  const works = [randomUUID(), randomUUID()];
  // [work, genre, price, language, rating count]
  const books = {
    popularInBudget: [0, genreB, 800, "de", 90],
    popularOtherEdition: [0, genreB, 700, "de", 10],
    lessPopular: [1, genreB, 800, "de", 5],
    overBudget: [1, genreB, 2000, "de", 500],
    english: [1, genreB, 800, "en", 400],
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
    popular = app.get(PopularBooksService);
    await prisma.genre.createMany({
      data: [
        { id: genreA, slug: `${key}-a`, name: "A" },
        { id: genreB, slug: `${key}-b`, name: "B" },
      ],
    });
    await prisma.author.create({ data: { id: authorId, slug: key, name: "Fallback Author" } });
    await prisma.work.createMany({ data: works.map((id) => ({ id, title: "W" })) });
    for (const [name, [work, genreId, price, language, ratings]] of Object.entries(books)) {
      await prisma.product.create({
        data: {
          id: ids[name as keyof typeof books],
          slug: `${key}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: works[work]!,
          genreId,
          title: name,
          description: "Private fallback fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language,
          pages: 100,
          publishedYear: 2000,
          priceCents: price,
          stock: 1,
          ratingAvg: 4,
          ratingCount: ratings,
          authors: { create: { authorId, position: 0 } },
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.genre.deleteMany({ where: { id: { in: [genreA, genreB] } } });
    }
    await app?.close();
  });

  it("drops the genre but keeps price, language and author; one edition per work, most popular first", async () => {
    // Nothing is in genre A; the author scopes the check to this test's books.
    const hard = { genre: `${key}-a`, priceMaxCents: 1000, language: "de" as const };
    const result = await popular.zeroResultFallback(
      hard,
      { preferShort: false, preferHardcover: false },
      { authorId },
    );
    expect(result.relaxed).toEqual(["genre"]);
    expect(result.relaxedSoftPreferences).toBe(true);
    expect(result.productIds).toEqual([ids.popularInBudget, ids.lessPopular]);
  });
});
