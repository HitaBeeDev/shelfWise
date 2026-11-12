export type RefundOutcome =
  { action: "refund"; restock: boolean; note: string } | { action: "none"; note: string };

/** Paid but not handed to the carrier yet: the copies are still in the shop. */
const BEFORE_DISPATCH = new Set(["PAID", "FULFILLED"]);
/** On their way or delivered: a copy comes back only after a return (CHECKLIST 26.4). */
const AFTER_DISPATCH = new Set(["SHIPPED", "DELIVERED"]);

/**
 * ★ What a `charge.refunded` means for an order (CHECKLIST 14.2, review 2026-11-11). Pure.
 *
 * - A full refund before dispatch → REFUNDED, copies back in stock (they never left).
 * - A full refund after dispatch → REFUNDED, stock untouched: the copy is only sellable
 *   again once it came back and was inspected (26.4), else damaged or never-returned
 *   copies would be sold.
 * - A partial refund (a damaged book, postage) → no status change; the admin decides.
 * - Already REFUNDED → nothing (a repeated event). Not captured yet → nothing to refund.
 */
export function refundOutcome(status: string, fullRefund: boolean): RefundOutcome {
  if (status === "REFUNDED") return { action: "none", note: "already refunded" };
  if (!BEFORE_DISPATCH.has(status) && !AFTER_DISPATCH.has(status)) {
    return { action: "none", note: `a refund for a ${status} order, which was never captured` };
  }
  if (!fullRefund) return { action: "none", note: "partial refund: the order stays as it is" };
  return BEFORE_DISPATCH.has(status)
    ? { action: "refund", restock: true, note: "refunded before dispatch, copies back in stock" }
    : {
        action: "refund",
        restock: false,
        note: "refunded after dispatch, stock waits for the returned copy",
      };
}
