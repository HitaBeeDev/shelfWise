import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchSuggestResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./search-suggest-data.fixture.js";
import { testIsbn } from "./setup/isbn.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().replaceAll("-", "").replace(/\d/g, "").slice(0, 8);
  const word = (w: string) => `${w}${tag}`; // letters only, unique per run
  const genreId = randomUUID();
  const emptyGenreId = randomUUID();
  const works = { garden: randomUUID(), other: randomUUID(), mid: randomUUID() };
  const seriesId = randomUUID();
  const authors = { author: randomUUID(), translator: randomUUID() };
  const ids = {
    paperback: randomUUID(),
    hardcover: randomUUID(),
    laterWord: randomUUID(),
    midWord: randomUUID(),
    withdrawn: randomUUID(),
  };

  const isbns = Object.fromEntries(Object.values(ids).map((id) => [id, testIsbn()]));
  /** The same book as an ISBN-10 with hyphens, the way it's printed in older books. */
  const asIsbn10 = (isbn13: string) => {
    const body = isbn13.slice(3, 12);
    const sum = [...body].reduce((n, d, i) => n + Number(d) * (10 - i), 0);
    const check = (11 - (sum % 11)) % 11;
    return `${body.slice(0, 1)}-${body.slice(1, 5)}-${body.slice(5)}-${check === 10 ? "X" : check}`;
  };

  const suggest = async (q: string) => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/search/suggest")
      .query({ q })
      .expect(200);
    return searchSuggestResponseSchema.parse(res.body);
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);

    await seedTestData(prisma, {
      genreId,
      tag,
      word,
      emptyGenreId,
      seriesId,
      works,
      authors,
      ids,
      isbns,
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.author.deleteMany({ where: { id: { in: Object.values(authors) } } });
      await prisma.work.deleteMany({ where: { id: { in: Object.values(works) } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
      await prisma.genre.deleteMany({ where: { id: { in: [genreId, emptyGenreId] } } });
    }
    await app?.close();
  });

  return {
    suggest,
    word,
    ids,
    isbns,
    asIsbn10,
    get app() {
      return app;
    },
    authors,
    genreId,
    tag,
  };
}
