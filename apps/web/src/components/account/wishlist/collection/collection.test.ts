import type { ProductSummary, WishlistItem } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { compositionFor } from "./composition-for";
import { inStock } from "./in-stock";
import { isShared } from "./is-shared";
import { sortItems } from "./sort-items";

const item = (id: string, title: string, priceCents: number, addedAt: string, stock = 1) =>
  ({
    productId: id,
    addedAt,
    book: { id, title, priceCents, stock } as ProductSummary,
  }) as WishlistItem;

const items = [
  item("a", "Zebra", 1500, "2026-12-01T10:00:00Z"),
  item("b", "apple", 900, "2026-12-03T10:00:00Z", 0),
  item("c", "Äpfel", 900, "2026-12-02T10:00:00Z"),
];
const ids = (list: WishlistItem[]) => list.map((i) => i.productId);

describe("sortItems", () => {
  it("reads recently saved as newest first", () => {
    expect(ids(sortItems(items, "recent"))).toEqual(["b", "c", "a"]);
  });

  it("sorts titles by the reader's language, ignoring case and accents", () => {
    expect(ids(sortItems(items, "title", "de"))).toEqual(["c", "b", "a"]);
  });

  it("puts the lowest price first and keeps the newest first between equal prices", () => {
    expect(ids(sortItems(items, "price"))).toEqual(["b", "c", "a"]);
  });

  it("never reorders the cached list itself", () => {
    sortItems(items, "title");
    expect(ids(items)).toEqual(["a", "b", "c"]);
  });
});

describe("list helpers", () => {
  it("offers only books in stock for the cart", () => {
    expect(inStock({ items }).map((b) => b.id)).toEqual(["a", "c"]);
  });

  it("calls a list shared only while it has a link", () => {
    expect(isShared({ shareToken: null })).toBe(false);
    expect(isShared({ shareToken: "tok" })).toBe(true);
  });
});

describe("compositionFor", () => {
  it("features one or two books, a gallery for three or four, the grid from five", () => {
    expect([1, 2, 3, 4, 5, 6, 40].map(compositionFor)).toEqual([
      "feature",
      "feature",
      "gallery",
      "gallery",
      "compact",
      "compact",
      "compact",
    ]);
  });
});
