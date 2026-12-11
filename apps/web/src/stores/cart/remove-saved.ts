import type { Cart } from "@shelfwise/shared";

export function removeSaved(cart: Cart, productId: string): Cart {
  return { ...cart, saved: cart.saved.filter((i) => i.product.id !== productId) };
}
