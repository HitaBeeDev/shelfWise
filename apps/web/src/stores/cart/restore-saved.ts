import type { Cart, CartItem } from "@shelfwise/shared";
import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

import { withTotals } from "./with-totals";

/** Back from the saved list into the cart, at most the stock left. Sold out: unchanged. */
export function restoreSaved(cart: Cart, productId: string): Cart {
  const item = cart.saved.find((i) => i.product.id === productId);
  if (!item?.available) return cart;
  const quantity = Math.min(item.quantity, item.product.stock, MAX_CART_LINE_QUANTITY);
  const line: CartItem = {
    id: item.id,
    product: item.product,
    quantity,
    unitPriceCents: item.unitPriceCents,
    lineTotalCents: item.unitPriceCents * quantity,
    notice: null,
    previousUnitPriceCents: null,
    gift: item.gift,
  };
  return {
    ...withTotals(cart, [...cart.items, line]),
    saved: cart.saved.filter((i) => i !== item),
  };
}
