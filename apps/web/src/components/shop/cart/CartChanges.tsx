"use client";

import type { Cart } from "@shelfwise/shared";

import { useFormat, useT } from "@/i18n/client";

/**
 * One summary line above the cart when something changed since the books were added, so a
 * change further down the list isn't missed. The details are on each line.
 */
export function CartChanges({ cart }: { cart: Cart }) {
  const t = useT();
  const format = useFormat();
  const soldOut = cart.items.filter((i) => i.notice === "OUT_OF_STOCK").length;
  const changed = cart.items.filter(
    (i) => i.notice === "QUANTITY_REDUCED" || i.notice === "PRICE_CHANGED",
  ).length;
  if (soldOut === 0 && changed === 0) return null;

  const parts = [
    soldOut > 0 &&
      t(soldOut === 1 ? "changes.soldOut.one" : "changes.soldOut.other", { count: soldOut }),
    changed > 0 &&
      t(changed === 1 ? "changes.changed.one" : "changes.changed.other", { count: changed }),
  ].filter((part): part is string => Boolean(part));

  return (
    <p
      role="status"
      className="rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
    >
      <span className="font-medium">{t("changes.since", { parts: format.list(parts) })}</span>{" "}
      <span className="text-ink-muted">{t("changes.check")}</span>
    </p>
  );
}
