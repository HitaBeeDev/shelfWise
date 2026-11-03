import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookSeed } from "@shelfwise/shared";

import { normalizeReport, reasonKind } from "./report.ts";

const book = (over: Partial<BookSeed>) =>
  ({
    language: "en",
    format: "PAPERBACK",
    descriptionSource: "OPEN_LIBRARY",
    genre: "fantasy",
    coverId: 1,
    ...over,
  }) as BookSeed;

describe("normalizeReport", () => {
  const report = normalizeReport({
    date: "2026-11-03",
    read: 4,
    catalog: [book({}), book({ language: "de", coverId: null })],
    rejected: [
      {
        isbn: "9780000000001",
        title: "An Ebook",
        reasons: ["no paperback/hardcover format (ebook)"],
      },
      {
        isbn: "9780000000002",
        title: "Pipe | Title",
        reasons: ["no paperback/hardcover format (none)", "no page count"],
      },
    ],
  });

  it("summarizes the run", () => {
    assert.match(report, /4 editions read → \*\*2 books\*\*, 2 rejected/);
    assert.match(report, /\| without a cover \(fallback\) \| 1 \|/);
  });

  it("counts reasons by kind, and what fixing one would rescue", () => {
    assert.match(report, /\| no paperback\/hardcover format \| 2 \|/);
    assert.match(
      report,
      /\*\*Fixing one thing would rescue\*\*[\s\S]*\| no paperback\/hardcover format \| 1 \|/,
    );
  });

  it("links examples to Open Library and escapes table pipes", () => {
    assert.match(
      report,
      /\[9780000000001\]\(https:\/\/openlibrary\.org\/isbn\/9780000000001\) An Ebook/,
    );
    assert.match(report, /Pipe \\\| Title/);
  });

  it("groups reasons with details under one kind", () => {
    assert.equal(
      reasonKind("not an English or German edition (est, eng)"),
      "not an English or German edition",
    );
    assert.equal(reasonKind("duplicate edition of 9780099448822"), "duplicate edition");
  });
});
