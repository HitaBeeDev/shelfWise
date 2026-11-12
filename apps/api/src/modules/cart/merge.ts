import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

/**
 * The quantity a user's line has after a guest line for the same book joins it (CHECKLIST
 * 13 "merge on login"). Pure.
 *
 * - Quantities are summed, then capped by the stock left and the per-line maximum.
 * - A book that can't be bought (sold out, deactivated) is never **added**; a line the
 *   user already had is kept unchanged, so the cart shows it as OUT_OF_STOCK as before.
 *
 * Returns the new quantity, or null when nothing should be written.
 */
export function mergedQuantity(
  userQuantity: number | null,
  guestQuantity: number,
  stock: number,
  isActive: boolean,
): number | null {
  const cap = isActive ? Math.min(stock, MAX_CART_LINE_QUANTITY) : 0;
  if (cap <= 0) return null;
  const merged = Math.min((userQuantity ?? 0) + guestQuantity, cap);
  return merged === userQuantity ? null : merged;
}
