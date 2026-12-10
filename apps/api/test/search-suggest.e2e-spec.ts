import { type SearchResponse } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./search-suggest.fixture.js";

describe("search suggestions (e2e) · title and edition", () => {
  const fixture = setup();
  const { suggest, word, ids, isbns, asIsbn10 } = fixture;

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

  it("finds an edition by ISBN-13 or hyphenated ISBN-10, only that one, active only", async () => {
    const hardcover = isbns[ids.hardcover]!;
    const bySuggest = await suggest(asIsbn10(hardcover));
    expect(bySuggest).toEqual({
      books: [expect.objectContaining({ id: ids.hardcover })],
      authors: [],
      genres: [],
    });

    const search = (q: string) =>
      request(fixture.app.getHttpServer()).get("/api/v1/search").query({ q }).expect(200);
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
    await request(fixture.app.getHttpServer())
      .get("/api/v1/search/suggest")
      .query({ q: "a" })
      .expect(400);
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
});
