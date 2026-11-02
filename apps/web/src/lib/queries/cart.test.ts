import type { Cart, CartItem } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { removeLine, setLineQuantity } from "./cart";

const item = (id: string, unit: number, quantity: number, notice: CartItem["notice"] = null) =>
  ({
    id,
    quantity,
    unitPriceCents: unit,
    lineTotalCents: unit * quantity,
    notice,
    product: { stock: 10 },
  }) as unknown as CartItem;

const cart = (items: CartItem[]): Cart => ({
  id: "c1",
  items,
  itemCount: items.reduce((n, i) => n + i.quantity, 0),
  subtotalCents: items.reduce((s, i) => s + i.lineTotalCents, 0),
});

describe("optimistic cart math", () => {
  it("changes a quantity and recomputes line total, count and subtotal", () => {
    const next = setLineQuantity(cart([item("a", 1299, 1), item("b", 2400, 1)]), "a", 3);
    expect(next.items[0]?.lineTotalCents).toBe(3897);
    expect(next.itemCount).toBe(4);
    expect(next.subtotalCents).toBe(3897 + 2400);
  });

  it("removes a line", () => {
    const next = removeLine(cart([item("a", 1299, 2), item("b", 2400, 1)]), "a");
    expect(next.items.map((i) => i.id)).toEqual(["b"]);
    expect(next.itemCount).toBe(1);
    expect(next.subtotalCents).toBe(2400);
  });

  it("leaves sold-out lines out of the count and subtotal", () => {
    const next = setLineQuantity(
      cart([item("a", 1299, 1), item("b", 2400, 1, "OUT_OF_STOCK")]),
      "a",
      2,
    );
    expect(next.itemCount).toBe(2);
    expect(next.subtotalCents).toBe(2598);
  });
});
