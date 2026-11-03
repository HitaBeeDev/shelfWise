import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookSeed, BookSeedAuthor } from "@shelfwise/shared";

import { groupCatalog, nameKey } from "./group.ts";

let isbn = 9780000000000;
const book = (
  work: Partial<BookSeed["work"]> & { title: string },
  authors: Partial<BookSeedAuthor>[],
): BookSeed =>
  ({
    isbn: String(isbn++),
    work: { openLibraryKey: null, firstPublishedYear: null, ...work },
    authors: authors.map((a) => ({ name: "X", openLibraryKey: null, role: "AUTHOR", ...a })),
  }) as BookSeed;

describe("nameKey", () => {
  it("ignores spacing, punctuation, case and accents", () => {
    assert.equal(nameKey("J. R. R. Tolkien"), nameKey("J.R.R. Tolkien"));
    assert.equal(nameKey("Emmi Itäranta"), nameKey("Emmi Itaranta"));
  });

  it("keeps non-Latin names apart (not all reduced to an empty string)", () => {
    assert.notEqual(nameKey("村上春樹"), nameKey("Евгений Замятин"));
    assert.notEqual(nameKey("村上春樹"), "");
  });
});

describe("groupCatalog", () => {
  it("merges one author's duplicate keys into the most used one", () => {
    const books = [
      book({ title: "It", openLibraryKey: "OL1W" }, [
        { name: "Stephen King", openLibraryKey: "OL19981A" },
      ]),
      book({ title: "The Stand", openLibraryKey: "OL2W" }, [
        { name: "Stephen King", openLibraryKey: "OL7829293A" },
      ]),
      book({ title: "Misery", openLibraryKey: "OL3W" }, [
        { name: "Stephen King", openLibraryKey: "OL19981A" },
      ]),
    ];
    const grouped = groupCatalog(books);
    assert.deepEqual(
      grouped.books.map((b) => b.authors[0]?.openLibraryKey),
      ["OL19981A", "OL19981A", "OL19981A"],
    );
    assert.deepEqual(grouped.merged.authors, [
      { name: "Stephen King", into: "OL19981A", from: ["OL7829293A"] },
    ]);
    assert.equal(grouped.authors.length, 1);
  });

  it("gives a keyless credit the key of the same-named author", () => {
    const grouped = groupCatalog([
      book({ title: "A" }, [{ name: "Patti Smith", openLibraryKey: "OL227412A" }]),
      book({ title: "B" }, [{ name: "Patti  Smith", openLibraryKey: null }]),
    ]);
    assert.deepEqual(
      grouped.books.map((b) => b.authors[0]),
      [
        { name: "Patti Smith", openLibraryKey: "OL227412A", role: "AUTHOR" },
        { name: "Patti Smith", openLibraryKey: "OL227412A", role: "AUTHOR" },
      ],
    );
  });

  it("merges duplicate works (same title, same author) and keeps the earliest year", () => {
    const austen = { name: "Jane Austen", openLibraryKey: "OL21594A" };
    const grouped = groupCatalog([
      book({ title: "Pride and Prejudice", openLibraryKey: "OL66554W", firstPublishedYear: 1813 }, [
        austen,
      ]),
      book(
        { title: "Pride and prejudice", openLibraryKey: "OL15165350W", firstPublishedYear: 2003 },
        [austen],
      ),
      book({ title: "Pride and Prejudice", openLibraryKey: "OL66554W", firstPublishedYear: 1813 }, [
        austen,
      ]),
    ]);
    assert.ok(grouped.books.every((b) => b.work.openLibraryKey === "OL66554W"));
    assert.ok(grouped.books.every((b) => b.work.firstPublishedYear === 1813));
    assert.equal(grouped.works.length, 1);
    assert.deepEqual(grouped.merged.works, [
      { name: "Pride and Prejudice", into: "OL66554W", from: ["OL15165350W"] },
    ]);
  });

  it("keeps editions with the same work key together even if their first authors differ", () => {
    const grouped = groupCatalog([
      book({ title: "Picasso", openLibraryKey: "OL145191W" }, [
        { name: "David Spence", openLibraryKey: "OL9A" },
      ]),
      book({ title: "Picasso", openLibraryKey: "OL145191W" }, [
        { name: "Pablo Picasso", openLibraryKey: "OL8A" },
      ]),
    ]);
    assert.equal(grouped.works.length, 1);
    assert.equal(grouped.works[0]?.isbns.length, 2);
  });

  it("keeps same-titled works by different authors apart", () => {
    const grouped = groupCatalog([
      book({ title: "Wild", openLibraryKey: "OL1W" }, [
        { name: "Cheryl Strayed", openLibraryKey: "OL1A" },
      ]),
      book({ title: "Wild", openLibraryKey: "OL2W" }, [
        { name: "Jay Griffiths", openLibraryKey: "OL2A" },
      ]),
    ]);
    assert.equal(grouped.works.length, 2);
    assert.deepEqual(grouped.merged.works, []);
  });

  it("lists a person once per book when duplicate records both credit them", () => {
    const grouped = groupCatalog([
      book({ title: "Mockingjay" }, [
        { name: "Suzanne Collins", openLibraryKey: "OL1394359A" },
        { name: "Suzanne Collins", openLibraryKey: "OL12737091A" },
      ]),
    ]);
    assert.equal(grouped.books[0]?.authors.length, 1);
  });
});
