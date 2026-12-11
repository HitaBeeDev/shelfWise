import { describe, expect, it } from "vitest";

import { entry } from "./bookshelf.fixtures";
import { countByStatus } from "./count-by-status";
import { filterShelf } from "./filter-shelf";
import { progressPercent } from "./progress-percent";
import { readInYear } from "./read-in-year";
import { readShelfCsv } from "./read-shelf-csv";
import { readingHistory } from "./reading-history";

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
