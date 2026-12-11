import type { Cart, GiftOptions, ProductSummary } from "@shelfwise/shared";
import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

import { changeQuantity } from "./change-quantity";
import { removeSaved } from "./remove-saved";
import { setGift } from "./set-gift";
import { withTotals } from "./with-totals";

/**
 * Adds to an existing line or appends a temporary one (the server gives it a real id).
 * `gift` undefined keeps an existing line's gift options, like the API.
 */
export function addProduct(
  cart: Cart,
  product: ProductSummary,
  quantity: number,
  gift?: GiftOptions | null,
): Cart {
  // A book saved for later comes back as a new line with the quantity asked (like the API).
  if (cart.saved.some((i) => i.product.id === product.id)) cart = removeSaved(cart, product.id);
  const existing = cart.items.find((i) => i.product.id === product.id);
  if (existing) {
    const added = changeQuantity(cart, product.id, quantity);
    return gift === undefined ? added : setGift(added, product.id, gift);
  }
  const capped = Math.min(quantity, product.stock, MAX_CART_LINE_QUANTITY);
  if (capped < 1) return cart;
  return withTotals(cart, [
    ...cart.items,
    {
      id: `pending-${product.id}`,
      product,
      quantity: capped,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * capped,
      notice: null,
      previousUnitPriceCents: null,
      gift: gift ?? null,
    },
  ]);
}
