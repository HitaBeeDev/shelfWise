import type { Cart, CartItem } from "@shelfwise/shared";

export function withTotals(cart: Cart, items: CartItem[]): Cart {
  const live = items.filter((i) => i.notice !== "OUT_OF_STOCK");
  return {
    ...cart,
    items,
    itemCount: live.reduce((n, i) => n + i.quantity, 0),
    subtotalCents: live.reduce((sum, i) => sum + i.lineTotalCents, 0),
  };
}
