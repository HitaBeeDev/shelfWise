import type { ShelfEntry } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import {
  countByStatus,
  filterShelf,
  importBatches,
  parseCsv,
  progressPercent,
  readingHistory,
  readInYear,
  readShelfCsv,
  shelfToCsv,
} from "./bookshelf";

const entry = (over: Partial<ShelfEntry>): ShelfEntry => ({
  id: "e",
  status: null,
  book: null,
  inShop: false,
  title: "T",
  author: "A",
  isbn: null,
  pages: null,
  owned: false,
  bought: false,
  startedOn: null,
  finishedOn: null,
  currentPage: null,
  rating: null,
  notes: null,
  tags: [],
  addedAt: "2026-01-02T10:00:00.000Z",
  updatedAt: "2026-01-02T10:00:00.000Z",
  ...over,
});

describe("CSV", () => {
  it("parses quotes, commas, line breaks in quotes, CRLF and a BOM", () => {
    expect(parseCsv('﻿a,"b, c","say ""hi""\nthere"\r\n1,2,3\r\n\r\n')).toEqual([
      ["a", "b, c", 'say "hi"\nthere'],
      ["1", "2", "3"],
    ]);
  });

  it("our export reads back the same, formulas defused", () => {
    const shelf = [
      entry({
        title: "=HYPERLINK(evil)",
        author: "Ann, Lee",
        isbn: "9780307265432",
        status: "READ",
        rating: 4,
        pages: 287,
        startedOn: "2025-03-01",
        finishedOn: "2025-03-20",
        tags: ["book club", "classics"],
        notes: 'Loved it.\nSaid "wow".',
        owned: true,
      }),
      entry({ title: "Plain", status: null }),
    ];
    const csv = shelfToCsv(shelf);
    expect(csv).toContain("'=HYPERLINK(evil)");
    expect(csv.split("\r\n")[0]).toMatch(/^Title,Author,ISBN13,My Rating/);
    const { rows, problems } = readShelfCsv(csv);
    expect(problems).toEqual([]);
    expect(rows[0]).toEqual({
      title: "=HYPERLINK(evil)",
      author: "Ann, Lee",
      isbn: "9780307265432",
      pages: 287,
      status: "READ",
      owned: true,
      startedOn: "2025-03-01",
      finishedOn: "2025-03-20",
      rating: 4,
      notes: 'Loved it.\nSaid "wow".',
      tags: ["book club", "classics"],
    });
    expect(rows[1]).toMatchObject({ title: "Plain", status: null, rating: null });
  });

  it("reads a Goodreads export: ISBN formulas, 0 ratings, shelves, bad values dropped", () => {
    const csv = [
      "Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies",
      '1,The Road,Cormac McCarthy,"McCarthy, Cormac",,="0307265439",="9780307265432",5,3.98,Knopf,Hardcover,287,2006,2006,2024/05/01,2023/12/24,"favorites, read","favorites (#3), read (#10)",read,,,,1,1',
      '2,Dune,Frank Herbert,"Herbert, Frank",,="",="",0,4.27,Ace,Paperback,,1990,1965,,2024/01/02,to-read,to-read (#1),to-read,,,,0,0',
      '3,Odd,Someone,,,="123",="",7,0,,,-5,,,2024/13/45,,currently-reading,,currently-reading,,,,0,0',
      ",No author,,,,,,,,,,,,,,,,,,,,,,",
    ].join("\n");
    const { rows, problems } = readShelfCsv(csv);
    expect(rows).toEqual([
      {
        title: "The Road",
        author: "Cormac McCarthy",
        isbn: "9780307265432",
        pages: 287,
        status: "READ",
        owned: true,
        startedOn: null,
        finishedOn: "2024-05-01",
        rating: 5,
        notes: null,
        tags: ["favorites"],
      },
      expect.objectContaining({ title: "Dune", status: "WANT_TO_READ", isbn: null, rating: null }),
      expect.objectContaining({
        title: "Odd",
        status: "READING",
        isbn: null,
        rating: null,
        pages: null,
        finishedOn: null,
      }),
    ]);
    expect(problems).toEqual([{ line: 5, message: "Enter the author" }]);
  });

  it("refuses a file without Title and Author columns", () => {
    expect(readShelfCsv("Foo,Bar\nX,Y").problems[0]!.message).toMatch(/title and author/);
    expect(readShelfCsv("").problems[0]!.message).toMatch(/empty/);
  });
});

it("splits imports under the body limit", () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ i, pad: "x".repeat(100) }));
  const batches = importBatches(rows, 300);
  expect(batches.flat()).toEqual(rows);
  expect(batches.every((b) => JSON.stringify(b).length <= 300 + b.length)).toBe(true);
  expect(batches.length).toBeGreaterThan(1);
});

describe("views", () => {
  const shelf = [
    entry({ id: "1", status: "READ", finishedOn: "2026-03-01", title: "B", tags: ["x"] }),
    entry({ id: "2", status: "READ", finishedOn: "2026-07-01", title: "A" }),
    entry({ id: "3", status: "READ", finishedOn: "2025-01-01" }),
    entry({ id: "4", status: "READ" }),
    entry({ id: "5", status: "READING", author: "Ursula Le Guin" }),
    entry({ id: "6" }),
  ];

  it("filters by status, tag and text; counts", () => {
    expect(filterShelf(shelf, { status: "READ", tag: "x", query: "" }).map((e) => e.id)).toEqual([
      "1",
    ]);
    expect(
      filterShelf(shelf, { status: "ALL", tag: null, query: "le guin" }).map((e) => e.id),
    ).toEqual(["5"]);
    expect(filterShelf(shelf, { status: "NONE", tag: null, query: "" }).map((e) => e.id)).toEqual([
      "6",
    ]);
    expect(countByStatus(shelf)).toEqual({ ALL: 6, NONE: 1, WANT_TO_READ: 0, READING: 1, READ: 4 });
  });

  it("goal progress and history by year, undated last", () => {
    expect(readInYear(shelf, 2026)).toBe(2);
    expect(readingHistory(shelf).map((g) => [g.year, g.entries.map((e) => e.id)])).toEqual([
      [2026, ["2", "1"]],
      [2025, ["3"]],
      [null, ["4"]],
    ]);
  });

  it("progress percent", () => {
    expect(progressPercent({ currentPage: 50, pages: 200 })).toBe(25);
    expect(progressPercent({ currentPage: 50, pages: null })).toBeNull();
    expect(progressPercent({ currentPage: 900, pages: 200 })).toBe(100);
  });
});

describe("readShelfCsv: other tools' headings", () => {
  it("reads a plain list of book and author names, whatever the heading style", () => {
    const { rows, problems } = readShelfCsv(
      'book_name,author_name\n1984,George Orwell\n"Thinking, Fast and Slow",Daniel Kahneman\n',
    );
    expect(problems).toEqual([]);
    expect(rows.map((r) => [r.title, r.author, r.status])).toEqual([
      ["1984", "George Orwell", null],
      ["Thinking, Fast and Slow", "Daniel Kahneman", null],
    ]);
  });

  it("matches headings loosely: case, spaces, underscores and hyphens", () => {
    for (const header of [
      "Book Name,Author Name",
      "BOOK-NAME,authors",
      "Name,Writer",
      "\uFEFFTitle,Author",
    ]) {
      expect(readShelfCsv(`${header}\nDune,Frank Herbert`).rows).toHaveLength(1);
    }
  });

  it("prefers the Goodreads column when both are there", () => {
    const { rows } = readShelfCsv("Name,Title,Author\nShelf copy,Dune,Frank Herbert");
    expect(rows[0]!.title).toBe("Dune");
  });
});
