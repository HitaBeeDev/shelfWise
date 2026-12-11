import type { Cart, GiftOptions } from "@shelfwise/shared";

/** A line's gift options (null: not a gift). The message is shown as typed until the server trims it. */
export function setGift(cart: Cart, productId: string, gift: GiftOptions | null): Cart {
  return {
    ...cart,
    items: cart.items.map((i) => (i.product.id === productId ? { ...i, gift } : i)),
  };
}
