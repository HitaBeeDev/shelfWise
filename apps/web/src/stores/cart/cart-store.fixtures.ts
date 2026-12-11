import type { Cart, CartItem, ProductSummary } from "@shelfwise/shared";

export const product = (id: string, priceCents: number, stock = 10) =>
  ({ id, title: id, priceCents, stock }) as unknown as ProductSummary;

export const line = (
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

export const cart = (items: CartItem[]): Cart => ({
  id: "c1",
  items,
  itemCount: items.reduce((n, i) => n + i.quantity, 0),
  subtotalCents: items.reduce((s, i) => s + i.lineTotalCents, 0),
  saved: [],
});

export const a = product("a", 1299);

export const b = product("b", 2400, 2);
