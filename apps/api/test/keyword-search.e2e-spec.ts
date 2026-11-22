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
  const [workA, workB, workC, workD] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const original = `${word("lantern")} Keeper`; // workC's original title
  const translated = `Der ${word("leuchten")} Wächter`;
  const orchard = `${word("orchard")} Tales of the Northern Valley`; // workD: only a German edition in the shop
  const publisher = `${word("Quill")} Verlag`;
  const seriesId = randomUUID();
  const seriesName = `The ${word("Lumen")} Saga`; // workC is book 1, workA book 2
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
    keeperEn: { title: original, author: "Ada Example", desc: "Quiet.", price: 700, work: workC },
    keeperDe: {
      title: translated,
      author: "Ada Example",
      desc: "Leise.",
      price: 800,
      work: workC,
      language: "de",
    },
    orchardDe: {
      title: `${word("obstgarten")} Geschichten`,
      author: "Ada Example",
      desc: "Leise.",
      price: 800,
      work: workD,
      language: "de",
    },
    fromQuill: {
      title: "Fourth Book",
      author: "Ada Example",
      desc: "Quiet.",
      price: 900,
      work: workB,
      publisher,
    },
  } as Record<
    string,
    {
      title: string;
      author: string;
      desc: string;
      price: number;
      work: string;
      language?: string;
      publisher?: string;
    }
  >;
  const ids: Record<string, string> = Object.fromEntries(
    Object.keys(books).map((k) => [k, randomUUID()]),
  );

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    search = app.get(KeywordSearchService);
    await prisma.genre.create({ data: { id: genreId, slug: `kw-${tag}`, name: "Test" } });
    await prisma.series.create({ data: { id: seriesId, slug: `kw-${tag}`, name: seriesName } });
    await prisma.work.createMany({
      data: [
        { id: workA, title: "A", seriesId, seriesPosition: 2 },
        { id: workB, title: "B" },
        { id: workC, title: original, seriesId, seriesPosition: 1 },
        { id: workD, title: orchard },
      ],
    });
    for (const [name, b] of Object.entries(books)) {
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
          publisher: b.publisher ?? "Test",
          format: "PAPERBACK",
          language: b.language ?? "en",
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
      await prisma.work.deleteMany({ where: { id: { in: [workA, workB, workC, workD] } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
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

  it("★ finds a translation by its work's original title", async () => {
    const hits = await search.otherTitles(orchard, {});
    expect(hits.originalTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    expect(hits.translatedTitle).toEqual([]);
    // the whole title typed: a second vote; one word of it: none
    expect(hits.wholeOtherTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    const partial = await search.otherTitles(word("orchard"), {});
    expect(partial.originalTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    expect(partial.wholeOtherTitle).toEqual([]);
  });

  it("★ uses another title only when no edition of the work matches by its own", async () => {
    // The English edition carries the original title itself: the German one isn't added
    expect((await search.otherTitles(original, {})).originalTitle).toEqual([]);
    // ... unless a filter leaves only the German edition
    const de = await search.otherTitles(original, { language: "de" });
    expect(de.originalTitle.map((h) => h.id)).toEqual([ids.keeperDe]);
    // The German title finds the English edition when only English is wanted
    const en = await search.otherTitles(translated, { language: "en" });
    expect(en.translatedTitle.map((h) => h.id)).toEqual([ids.keeperEn]);
    expect((await search.otherTitles(translated, {})).translatedTitle).toEqual([]);
  });

  it("★ finds a publisher's books by name, typos allowed, within the hard filters", async () => {
    const name = word("Quill");
    expect((await search.publisher(name, {})).map((h) => h.id)).toEqual([ids.fromQuill]);
    expect((await search.publisher(`${name} Verlag`, {})).map((h) => h.id)).toEqual([
      ids.fromQuill,
    ]);
    // one typo in a name of 8+ letters: drop the second letter
    const typo = name[0] + name.slice(2);
    expect((await search.publisher(typo, {})).map((h) => h.id)).toEqual([ids.fromQuill]);
    expect(await search.publisher(name, { priceMaxCents: 500 })).toEqual([]);
  });

  it("has the publisher in the tsvector, below title and author", async () => {
    const hits = await search.fullText(word("Quill"), {});
    expect(hits.map((h) => h.id)).toEqual([ids.fromQuill]);
  });

  it("★ finds a series' books in series order, by name, a typo, or inside a longer query", async () => {
    const order = (hits: { id: string }[]) => hits.map((h) => h.id);
    const book1 = [ids.keeperEn, ids.keeperDe].sort();
    const byName = order(await search.series(seriesName, {}));
    expect(byName.slice(0, 2).sort()).toEqual(book1);
    expect(byName.slice(2)).toEqual([ids.inTitle]);
    const lumen = word("Lumen");
    const typo = `${lumen.slice(0, 2)}${lumen.slice(3)} saga`; // a letter missing
    expect(order(await search.series(typo, {}))).toHaveLength(3);
    expect(order(await search.series(`gifts for fans of ${lumen} saga`, {}))).toHaveLength(3);
    // within the hard filters
    expect(order(await search.series(seriesName, { language: "de" }))).toEqual([ids.keeperDe]);
    expect(await search.series(word("unrelated"), {})).toEqual([]);
  });
});
