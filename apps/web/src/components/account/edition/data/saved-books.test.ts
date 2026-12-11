import { describe, expect, it } from "vitest";

import { book } from "./edition-fixtures/book";
import { item } from "./edition-fixtures/item";
import { list } from "./edition-fixtures/list";
import { savedBooks } from "./saved-books";

describe("savedBooks", () => {
  it("lists every saved edition once, newest first, across lists", () => {
    const a = book("a");
    const b = book("b");
    const lists = [
      list([item(a, "2026-11-01T10:00:00Z")]),
      list([item(b, "2026-11-20T10:00:00Z"), item(a, "2026-11-25T10:00:00Z")]),
    ];
    expect(savedBooks(lists).map((i) => i.productId)).toEqual(["a", "b"]);
  });
});
