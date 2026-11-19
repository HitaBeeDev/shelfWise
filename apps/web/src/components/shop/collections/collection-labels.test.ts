import { describe, expect, it } from "vitest";

import { shelfBooks } from "./collection-labels";

describe("shelfBooks", () => {
  it("puts in-stock books first, keeps staff order within each group, and cuts to size", () => {
    const books = [
      { id: "a", book: { stock: 0 } },
      { id: "b", book: { stock: 2 } },
      { id: "c", book: { stock: 0 } },
      { id: "d", book: { stock: 1 } },
    ];
    expect(shelfBooks(books, 3).map((b) => b.id)).toEqual(["b", "d", "a"]);
  });
});
