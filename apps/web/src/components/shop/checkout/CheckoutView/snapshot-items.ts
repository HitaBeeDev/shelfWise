import type { Cart } from "@shelfwise/shared";

/** The books the confirmation page lists (the status endpoint has no order details). */
export function snapshotItems(cart: Cart) {
  return cart.items
    .filter((i) => i.notice !== "OUT_OF_STOCK")
    .map((i) => ({
      title: i.product.title,
      format: i.product.format,
      quantity: i.quantity,
      lineTotalCents: i.lineTotalCents,
      gift: i.gift,
    }));
}
