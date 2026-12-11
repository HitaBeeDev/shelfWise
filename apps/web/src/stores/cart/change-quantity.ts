import type { Cart } from "@shelfwise/shared";

import { capFor } from "./cap-for";
import { withTotals } from "./with-totals";

export function changeQuantity(cart: Cart, productId: string, delta: number): Cart {
  return withTotals(
    cart,
    cart.items.map((i) => {
      if (i.product.id !== productId) return i;
      const quantity = Math.min(capFor(i), Math.max(1, i.quantity + delta));
      return { ...i, quantity, lineTotalCents: i.unitPriceCents * quantity };
    }),
  );
}
