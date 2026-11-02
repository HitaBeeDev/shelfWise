"use client";

import type { Cart } from "@shelfwise/shared";

/**
 * One summary line above the cart when something changed since the books were added, so a
 * change further down the list isn't missed. The details are on each line.
 */
export function CartChanges({ cart }: { cart: Cart }) {
  const soldOut = cart.items.filter((i) => i.notice === "OUT_OF_STOCK").length;
  const changed = cart.items.filter(
    (i) => i.notice === "QUANTITY_REDUCED" || i.notice === "PRICE_CHANGED",
  ).length;
  if (soldOut === 0 && changed === 0) return null;

  const parts = [
    soldOut > 0 && `${soldOut} ${soldOut === 1 ? "book has" : "books have"} sold out`,
    changed > 0 &&
      `${changed} ${changed === 1 ? "book has" : "books have"} a new price or quantity`,
  ].filter(Boolean);

  return (
    <p
      role="status"
      className="rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
    >
      <span className="font-medium">Since you added them, {parts.join(" and ")}.</span>{" "}
      <span className="text-ink-muted">Check the highlighted books below.</span>
    </p>
  );
}
