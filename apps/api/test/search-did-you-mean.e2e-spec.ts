import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/**
 * ★ Zero results: "Did you mean …?" and related genres, against Postgres. Two books carry
 * a made-up title word; the query misspells it so that neither full text nor title
 * trigrams find them, only the spelling fix does.
 */
describe("did you mean (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `dym-${randomUUID().slice(0, 8)}`;
  const WORD = "zorquabe";
  const TYPO = "zroquabe"; // two letters swapped: one edit
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID()];
  const ids = [randomUUID(), randomUUID()];

  const search = async (q: string) => {
    const res = await request(app.getHttpServer()).get("/api/v1/search").query({ q }).expect(200);
    return searchResponseSchema.parse(res.body);
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: key, name: `Genre ${key}` } });
    await prisma.work.createMany({
      data: workIds.map((id, i) => ({ id, title: `The ${WORD} ${i + 1}` })),
    });
    for (const [i, id] of ids.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `${key}-${i}`,
          isbn: testIsbn(),
          workId: workIds[i]!,
          genreId,
          title: `The ${WORD} ${i + 1}`,
          description: "Private spelling fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 900,
          stock: 1,
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("suggests the corrected query and the genre its books are in", async () => {
    const result = await search(TYPO);
    expect(result.items).toEqual([]);
    expect(result.fallback?.didYouMean).toBe(WORD);
    expect(result.fallback?.relatedGenres.map((g) => g.slug)).toContain(key);
    // And the suggestion really finds them, first.
    const fixed = await search(WORD);
    expect(
      fixed.items
        .slice(0, 2)
        .map((i) => i.id)
        .sort(),
    ).toEqual([...ids].sort());
  });

  it("keeps the rest of the query and offers nothing when the fix still finds nothing", async () => {
    // Under 1 euro: the corrected search is empty too, so no suggestion.
    const result = await search(`${TYPO} under 1 euro`);
    expect(result.items).toEqual([]);
    expect(result.fallback?.didYouMean).toBeNull();
  });

  it("offers neither for nonsense", async () => {
    const result = await search("xqzwv blorftqk");
    expect(result.fallback?.didYouMean).toBeNull();
    expect(result.fallback?.relatedGenres).toEqual([]);
  });
});
