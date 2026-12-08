import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";

/**
 * Summed, then capped by stock. A book that can't be bought is never added. Null means
 * nothing should be written.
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
