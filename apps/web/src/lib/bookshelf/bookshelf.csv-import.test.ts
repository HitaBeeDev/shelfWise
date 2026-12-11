import { describe, expect, it } from "vitest";

import { importBatches } from "./import-batches";
import { readShelfCsv } from "./read-shelf-csv";

describe("CSV", () => {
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
