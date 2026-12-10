import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { keywordSearchBooks } from "./keyword-search-books.fixture.js";
import { seedTestData } from "./keyword-search-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().replaceAll("-", "").replace(/\d/g, "").slice(0, 8);
  const word = (w: string) => `${w}${tag}`; // e.g. "frostqzab…": unique, letters only
  const genreId = randomUUID();
  const [workA, workB, workC, workD] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const original = `${word("lantern")} Keeper`; // workC's original title
  const translated = `Der ${word("leuchten")} Wächter`;
  const orchard = `${word("orchard")} Tales of the Northern Valley`; // workD: only a German edition in the shop
  const publisher = `${word("Quill")} Verlag`;
  const seriesId = randomUUID();
  const seriesName = `The ${word("Lumen")} Saga`; // workC is book 1, workA book 2
  const { books, ids } = keywordSearchBooks(
    word,
    workA,
    workB,
    workC,
    workD,
    original,
    translated,
    publisher,
  );

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, {
      genreId,
      tag,
      seriesId,
      seriesName,
      workA,
      workB,
      workC,
      original,
      workD,
      orchard,
      books,
      ids,
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: { in: [workA, workB, workC, workD] } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  return {
    get prisma() {
      return prisma;
    },
    word,
    ids,
    workA,
    orchard,
    original,
    translated,
    seriesName,
  };
}
