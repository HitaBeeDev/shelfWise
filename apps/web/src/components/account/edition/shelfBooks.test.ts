import { describe, expect, it } from "vitest";

import { shelfBooks } from "./edition-data";
import { book, entry, item, list } from "./edition-fixtures";

describe("shelfBooks", () => {
  it("merges wishlist and bookshelf, each work once, the bookshelf's entry winning", () => {
    const a = book("a");
    const b = book("b");
    const shelf = [
      entry("s1", "2026-11-10T10:00:00Z", a),
      entry("s2", "2026-11-30T10:00:00Z", null),
    ];
    const lists = [list([item(a, "2026-11-28T10:00:00Z"), item(b, "2026-11-29T10:00:00Z")])];
    const books = shelfBooks(lists, shelf);
    expect(books.map((x) => [x.key, x.source])).toEqual([
      ["t:shelf s2|b", "shelf"],
      ["w:work-b", "wishlist"],
      ["w:work-a", "shelf"],
    ]);
  });

  it("keeps at most six", () => {
    const lists = [
      list(Array.from({ length: 9 }, (_, i) => item(book(`b${i}`), `2026-11-0${i + 1}T10:00:00Z`))),
    ];
    expect(shelfBooks(lists, [])).toHaveLength(6);
  });
});
