import { describe, expect, it } from "vitest";

import { entry } from "./bookshelf.fixtures";
import { parseCsv } from "./parse-csv";
import { readShelfCsv } from "./read-shelf-csv";
import { shelfToCsv } from "./shelf-to-csv";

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
});
