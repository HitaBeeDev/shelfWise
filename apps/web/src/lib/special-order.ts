import type { SpecialOrder, SpecialOrderStatus } from "@shelfwise/shared";

import { FORMAT_LABEL } from "@/lib/routes";

/** What each status means, for the customer and for staff. */
export const SPECIAL_ORDER_STATUS = {
  OPEN: { customer: "We're looking", staff: "Open", tone: "accent" },
  AVAILABLE: { customer: "In the shop", staff: "Available", tone: "success" },
  UNAVAILABLE: { customer: "Can't get it", staff: "Unavailable", tone: "warning" },
} as const satisfies Record<
  SpecialOrderStatus,
  { customer: string; staff: string; tone: "accent" | "success" | "warning" }
>;

/** "ISBN 9783257229530 · Paperback": what the customer told us beyond title and author. */
export function specialOrderDetails(order: Pick<SpecialOrder, "isbn" | "format">): string {
  return [
    order.isbn ? `ISBN ${order.isbn}` : null,
    order.format ? FORMAT_LABEL[order.format] : "Any format",
  ]
    .filter(Boolean)
    .join(" · ");
}
