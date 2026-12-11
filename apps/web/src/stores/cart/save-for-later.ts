import type { Cart, SavedCartItem } from "@shelfwise/shared";

import { withTotals } from "./with-totals";

/** "Save for later": the line leaves the cart (and its totals) for the saved list. */
export function saveForLater(cart: Cart, productId: string, now = new Date()): Cart {
  const item = cart.items.find((i) => i.product.id === productId);
  if (!item) return cart;
  const saved: SavedCartItem = {
    id: item.id,
    product: item.product,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    available: item.notice !== "OUT_OF_STOCK",
    previousUnitPriceCents: null,
    savedAt: now.toISOString(),
    gift: item.gift,
  };
  return {
    ...withTotals(
      cart,
      cart.items.filter((i) => i !== item),
    ),
    saved: [saved, ...cart.saved.filter((i) => i.product.id !== productId)],
  };
}
