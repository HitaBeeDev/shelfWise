export type RefundOutcome =
  { action: "refund"; restock: boolean; note: string } | { action: "none"; note: string };

const BEFORE_DISPATCH = new Set(["PAID", "FULFILLED"]);
const AFTER_DISPATCH = new Set(["SHIPPED", "DELIVERED"]);

/**
 * A full refund after dispatch leaves stock untouched: a copy is only sellable again once
 * it's back and inspected, or damaged and never-returned copies would be sold. A partial
 * refund changes no status; the admin decides.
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
