import type { Cart } from "@shelfwise/shared";

import { withTotals } from "./with-totals";

export function removeProduct(cart: Cart, productId: string): Cart {
  return withTotals(
    cart,
    cart.items.filter((i) => i.product.id !== productId),
  );
}
