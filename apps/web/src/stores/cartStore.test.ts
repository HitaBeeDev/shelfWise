import type { Cart, CartItem, ProductSummary } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import {
  addProduct,
  changeQuantity,
  removeProduct,
  removeSaved,
  restoreSaved,
  saveForLater,
  setGift,
  splitAlreadyInCart,
} from "./cartStore";

const product = (id: string, priceCents: number, stock = 10) =>
  ({ id, title: id, priceCents, stock }) as unknown as ProductSummary;

const line = (
  p: ProductSummary,
  quantity: number,
  notice: CartItem["notice"] = null,
): CartItem => ({
  id: `line-${p.id}`,
  product: p,
  quantity,
  unitPriceCents: p.priceCents,
  lineTotalCents: p.priceCents * quantity,
  notice,
  previousUnitPriceCents: null,
  gift: null,
});

const cart = (items: CartItem[]): Cart => ({
  id: "c1",
  items,
  itemCount: items.reduce((n, i) => n + i.quantity, 0),
  subtotalCents: items.reduce((s, i) => s + i.lineTotalCents, 0),
  saved: [],
});

const a = product("a", 1299);
const b = product("b", 2400, 2);

describe("cart store math (optimistic, display only)", () => {
  it("changes a quantity by a delta and recomputes totals", () => {
    const next = changeQuantity(cart([line(a, 1), line(b, 1)]), "a", +2);
    expect(next.items[0]?.quantity).toBe(3);
    expect(next.itemCount).toBe(4);
    expect(next.subtotalCents).toBe(3 * 1299 + 2400);
  });

  it("never goes below 1 or above the stock", () => {
    expect(changeQuantity(cart([line(a, 1)]), "a", -5).items[0]?.quantity).toBe(1);
    expect(changeQuantity(cart([line(b, 1)]), "b", +5).items[0]?.quantity).toBe(2);
  });

  it("removes a product's line", () => {
    const next = removeProduct(cart([line(a, 2), line(b, 1)]), "a");
    expect(next.items.map((i) => i.product.id)).toEqual(["b"]);
    expect(next.subtotalCents).toBe(2400);
  });

  it("adds a new line, or to an existing one, capped by stock", () => {
    const added = addProduct(cart([line(a, 1)]), b, 1);
    expect(added.items.map((i) => i.id)).toEqual(["line-a", "pending-b"]);
    expect(addProduct(added, b, 5).items[1]?.quantity).toBe(2);
  });

  it("sets gift options when adding, keeps them when added again without, never changes money", () => {
    const wrapped = addProduct(cart([]), a, 1, { message: "Hi" });
    expect(wrapped.items[0]?.gift).toEqual({ message: "Hi" });
    const again = addProduct(wrapped, a, 1);
    expect(again.items[0]).toMatchObject({ quantity: 2, gift: { message: "Hi" } });
    expect(addProduct(again, a, 1, null).items[0]?.gift).toBeNull();
    const unwrapped = setGift(again, "a", null);
    expect(unwrapped.items[0]?.gift).toBeNull();
    expect(unwrapped.subtotalCents).toBe(again.subtotalCents);
  });

  it("leaves sold-out lines out of count and subtotal", () => {
    const next = changeQuantity(cart([line(a, 1), line(b, 1, "OUT_OF_STOCK")]), "a", +1);
    expect(next.itemCount).toBe(2);
    expect(next.subtotalCents).toBe(2598);
  });
});

describe("save for later (CHECKLIST 25.7)", () => {
  const a = product("a", 1000, 3);
  const b = product("b", 500);

  it("moves a line out of the cart and its totals, newest saved first, and back", () => {
    const start = cart([line(a, 2), line(b, 1)]);
    const saved = saveForLater(start, "a", new Date("2026-11-23T10:00:00Z"));
    expect(saved).toMatchObject({ itemCount: 1, subtotalCents: 500 });
    expect(saved.saved).toEqual([
      expect.objectContaining({
        id: "line-a",
        quantity: 2,
        available: true,
        savedAt: "2026-11-23T10:00:00.000Z",
      }),
    ]);
    const twice = saveForLater(saved, "b");
    expect(twice.saved.map((i) => i.product.id)).toEqual(["b", "a"]);
    const back = restoreSaved(twice, "a");
    expect(back).toMatchObject({ itemCount: 2, subtotalCents: 2000 });
    expect(back.saved.map((i) => i.product.id)).toEqual(["b"]);
    expect(removeSaved(back, "b").saved).toEqual([]);
  });

  it("a sold-out saved book doesn't come back; adding a saved book moves it back fresh", () => {
    const saved = saveForLater(cart([line(a, 2, "OUT_OF_STOCK")]), "a");
    expect(saved.saved[0]!.available).toBe(false);
    expect(restoreSaved(saved, "a")).toBe(saved);
    const ok = saveForLater(cart([line(a, 2)]), "a");
    const added = addProduct(ok, a, 1);
    expect(added.saved).toEqual([]);
    expect(added.items).toEqual([expect.objectContaining({ quantity: 1 })]);
  });
});

describe("no silent second copy (CHECKLIST 25.7)", () => {
  it("'add all' leaves out books already in the cart; saved ones count as not in it", () => {
    const [a, b, c] = [product("a", 100), product("b", 100), product("c", 100)];
    const withSaved = saveForLater(cart([line(a, 1), line(c, 1)]), "c");
    expect(splitAlreadyInCart(withSaved, [a, b, c])).toEqual({ toAdd: [b, c], already: [a] });
    expect(splitAlreadyInCart(null, [a])).toEqual({ toAdd: [a], already: [] });
  });
});
