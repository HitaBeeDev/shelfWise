import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { parseQuery } from "../src/modules/search/parse-query.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { hardFilterMatches, seedTestData } from "./hard-filters-data.fixture.js";

export function setup() {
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
    await seedTestData(prisma, {
      parentId,
      key,
      childId,
      otherGenreId,
      authorId,
      otherAuthorId,
      workId,
      otherWorkId,
      books,
      base,
      ids,
    });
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

  const matching = hardFilterMatches(() => prisma, hard, ids);

  return {
    query,
    matching,
    authorId,
    ids,
    workId,
    get prisma() {
      return prisma;
    },
    hard,
  };
}
