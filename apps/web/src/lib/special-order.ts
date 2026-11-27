import type { SpecialOrder, SpecialOrderStatus } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";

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
export function specialOrderDetails(
  order: Pick<SpecialOrder, "isbn" | "format">,
  lang: Locale = "en",
): string {
  const t = getT(lang);
  return [
    order.isbn ? `ISBN ${order.isbn}` : null,
    order.format ? t(`format.${order.format}.label`) : t("special.anyFormat"),
  ]
    .filter(Boolean)
    .join(" · ");
}
