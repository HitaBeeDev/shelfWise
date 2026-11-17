import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { KeywordSearchService } from "../src/modules/search/keyword-search.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Full text and title trigrams against Postgres, on made-up words the seed can't contain. */
describe("keyword search (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let search: KeywordSearchService;
  const tag = randomUUID().replaceAll("-", "").replace(/\d/g, "").slice(0, 8);
  const word = (w: string) => `${w}${tag}`; // e.g. "frostqzab…": unique, letters only
  const genreId = randomUUID();
  const [workA, workB] = [randomUUID(), randomUUID()];
  const books = {
    inTitle: {
      title: `The ${word("frost")} Garden`,
      author: "Ada Example",
      desc: "Quiet.",
      price: 900,
      work: workA,
    },
    inDescription: {
      title: "Other Book",
      author: "Ada Example",
      desc: `A ${word("frost")} night.`,
      price: 900,
      work: workB,
    },
    byAuthor: {
      title: "Third Book",
      author: `Hiro ${word("murak")}`,
      desc: "Quiet.",
      price: 900,
      work: workB,
    },
    overBudget: {
      title: `${word("frost")} Expensive`,
      author: "Ada Example",
      desc: "Quiet.",
      price: 5000,
      work: workB,
    },
  };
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
    search = app.get(KeywordSearchService);
    await prisma.genre.create({ data: { id: genreId, slug: `kw-${tag}`, name: "Test" } });
    await prisma.work.createMany({
      data: [
        { id: workA, title: "A" },
        { id: workB, title: "B" },
      ],
    });
    for (const [name, b] of Object.entries(books) as [
      keyof typeof books,
      (typeof books)[keyof typeof books],
    ][]) {
      await prisma.product.create({
        data: {
          id: ids[name],
          slug: `kw-${tag}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: b.work,
          genreId,
          title: b.title,
          authorNames: b.author,
          description: b.desc,
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: b.price,
          stock: 1,
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: { in: [workA, workB] } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("ranks a title match above a description match, within the hard filters", async () => {
    // "cozy" also matches seed books; only this test's books are compared.
    const all = await search.fullText(`cozy ${word("frost")}`, { priceMaxCents: 1000 });
    const mine = new Set(Object.values(ids));
    const hits = all.filter((h) => mine.has(h.id));
    expect(hits.map((h) => h.id)).toEqual([ids.inTitle, ids.inDescription]);
    expect(hits[0]!.score).toBeGreaterThan(hits[1]!.score);
  });

  it("finds a book by its author's name (author names are in the tsvector)", async () => {
    const hits = await search.fullText(word("murak"), {});
    expect(hits.map((h) => h.id)).toEqual([ids.byAuthor]);
  });

  it("matches a prefix: the start of a word finds the whole word", async () => {
    const hits = await search.fullText(word("frost").slice(0, -2), { priceMaxCents: 1000 });
    expect(hits.map((h) => h.id)).toContain(ids.inTitle);
  });

  it("finds a typo'd title by trigram, and leaves out the 'like X' work", async () => {
    const typo = `${word("frost")} Gardn`;
    expect((await search.titleTrigram(typo, {})).map((h) => h.id)).toContain(ids.inTitle);
    expect(
      (await search.titleTrigram(typo, {}, { excludeWorkIds: [workA] })).map((h) => h.id),
    ).not.toContain(ids.inTitle);
  });
});
