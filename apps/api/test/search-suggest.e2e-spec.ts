import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { type SearchResponse, searchSuggestResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** `GET /search/suggest` against Postgres, on made-up words the seed can't contain. */
describe("search suggestions (e2e)", () => {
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

    await prisma.genre.createMany({
      data: [
        { id: genreId, slug: `sg-${tag}`, name: `Lyric ${word("verse")}` },
        { id: emptyGenreId, slug: `sg-${tag}-empty`, name: `Empty ${word("verse")}` },
      ],
    });
    await prisma.series.create({
      data: { id: seriesId, slug: `sg-${tag}`, name: `The ${word("ember")} Cycle` },
    });
    await prisma.work.createMany({
      // The Road's original title differs from the edition's (a translation, say)
      // The Road is book 1 of a series, the Garden book 2
      data: Object.values(works).map((id) => ({
        id,
        title: id === works.other ? `${word("lantern")} Keeper` : "W",
        ...(id === works.other ? { seriesId, seriesPosition: 1 } : {}),
        ...(id === works.garden ? { seriesId, seriesPosition: 2 } : {}),
      })),
    });
    await prisma.author.createMany({
      data: [
        { id: authors.author, slug: `sg-${tag}-a`, name: `Hilde ${word("kranich")}` },
        { id: authors.translator, slug: `sg-${tag}-t`, name: `Tom ${word("wendel")}` },
      ],
    });
    const books: [string, string, string, number, boolean][] = [
      // id, work, title, ratings, active
      [ids.paperback, works.garden, `${word("frost")} Garden`, 5, true],
      [ids.hardcover, works.garden, `${word("frost")} Garden`, 50, true],
      [ids.laterWord, works.other, `The ${word("frost")} Road`, 1, true],
      [ids.midWord, works.mid, `Un${word("frost")} Days`, 900, true],
      [ids.withdrawn, works.mid, `${word("frost")} Withdrawn`, 900, false],
    ];
    for (const [id, workId, title, ratingCount, isActive] of books) {
      await prisma.product.create({
        data: {
          id,
          slug: `sg-${tag}-${id.slice(0, 8)}`,
          isbn: isbns[id]!,
          workId,
          genreId,
          title,
          authorNames: `Hilde ${word("kranich")}`,
          description: "Quiet.",
          publisher: "Test",
          format: id === ids.hardcover ? "HARDCOVER" : "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1200,
          stock: 3,
          ratingCount,
          isActive,
        },
      });
    }
    await prisma.productAuthor.createMany({
      data: [
        ...Object.values(ids).map((productId) => ({
          productId,
          authorId: authors.author,
          role: "AUTHOR" as const,
          position: 0,
        })),
        { productId: ids.paperback, authorId: authors.translator, role: "TRANSLATOR", position: 1 },
      ],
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

  it("puts a title that starts with the text first, one edition per work, active only", async () => {
    const { books } = await suggest(word("frost"));
    // Garden (starts with it, most-rated edition), then The … Road (a later word), then
    // "Un…frost" only as a near spelling despite 900 ratings; the withdrawn one is hidden.
    expect(books.map((b) => b.id)).toEqual([ids.hardcover, ids.laterWord, ids.midWord]);
  });

  it("finds a misspelt title", async () => {
    const { books } = await suggest(`${word("frost")} Gardn`);
    expect(books.map((b) => b.id)).toContain(ids.hardcover);
  });

  it("suggests an author by a later word or a typo, and fills the books with theirs", async () => {
    const byWord = await suggest(word("kranich").slice(0, -3)); // typed so far
    expect(byWord.authors.map((a) => a.id)).toEqual([authors.author]);

    const typo = word("kranich").replace("kranich", "krainch"); // swapped letters
    const byTypo = await suggest(typo);
    expect(byTypo.authors.map((a) => a.id)).toEqual([authors.author]);
    expect(byTypo.books.map((b) => b.id)).toEqual(
      expect.arrayContaining([ids.hardcover, ids.laterWord, ids.midWord]),
    );
    expect(byTypo.books.map((b) => b.id)).not.toContain(ids.withdrawn);
  });

  it("doesn't suggest someone credited only as translator", async () => {
    const { authors: found } = await suggest(word("wendel"));
    expect(found).toEqual([]);
  });

  it("suggests a genre with books by a word of its name, never an empty one", async () => {
    const { genres } = await suggest(word("verse").slice(0, -2));
    expect(genres).toEqual([{ id: genreId, slug: `sg-${tag}`, name: `Lyric ${word("verse")}` }]);
  });

  it("finds an edition by ISBN-13 or hyphenated ISBN-10, only that one, active only", async () => {
    const hardcover = isbns[ids.hardcover]!;
    const bySuggest = await suggest(asIsbn10(hardcover));
    expect(bySuggest).toEqual({
      books: [expect.objectContaining({ id: ids.hardcover })],
      authors: [],
      genres: [],
    });

    const search = (q: string) =>
      request(app.getHttpServer()).get("/api/v1/search").query({ q }).expect(200);
    const found = (await search(`ISBN ${hardcover}`)).body as SearchResponse;
    expect(found.items.map((i) => i.id)).toEqual([ids.hardcover]);
    expect(found.items[0]!.matchReasons).toEqual([`ISBN ${hardcover}`]);

    // The withdrawn edition's ISBN finds nothing, and there is no popular fallback shelf.
    const withdrawn = (await search(isbns[ids.withdrawn]!)).body as SearchResponse;
    expect(withdrawn.items).toEqual([]);
    expect(withdrawn.fallback).toBeNull();
    expect((await suggest(isbns[ids.withdrawn]!)).books).toEqual([]);
  });

  it("treats LIKE wildcards as text and validates the length", async () => {
    expect(await suggest("%%")).toEqual({ books: [], authors: [], genres: [] });
    await request(app.getHttpServer()).get("/api/v1/search/suggest").query({ q: "a" }).expect(400);
  });

  it("★ suggests a book by its work's original title, typos too", async () => {
    expect((await suggest(word("lantern"))).books.map((b) => b.id)).toEqual([ids.laterWord]);
    expect((await suggest(`${word("lantern")} Keeper`)).books.map((b) => b.id)).toEqual([
      ids.laterWord,
    ]);
    expect((await suggest(`${word("lantern")} Kepeer`)).books.map((b) => b.id)).toEqual([
      ids.laterWord,
    ]);
  });

  it("★ suggests a series' books in series order by a word of its name", async () => {
    // book 1 (the Road), then book 2 (the Garden: one edition, the more rated hardcover)
    expect((await suggest(word("ember"))).books.map((b) => b.id)).toEqual([
      ids.laterWord,
      ids.hardcover,
    ]);
  });
});
