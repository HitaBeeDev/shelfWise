import { deliveryEstimate, type OrderStatus, type ShippingMethod } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate/format-day-range";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";

export const PAID: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

export const SENT: OrderStatus[] = ["SHIPPED", "DELIVERED"];

export interface TimelineStep {
  title: string;
  detail: string;
  state: "done" | "current" | "upcoming";
}

/**
 * Every book at checkout is in stock, so the shop's delivery estimate applies.
 */
export function timelineSteps(
  status: OrderStatus | undefined,
  /** Unknown (a guest's link opened in another tab): the steps without dates. */
  method: ShippingMethod | undefined,
  now: number,
  lang: Locale = "en",
): TimelineStep[] {
  const t = getT(lang);
  const estimate = method && deliveryEstimate(new Date(now), method);
  const paid = status !== undefined && PAID.includes(status);
  const sent = status !== undefined && SENT.includes(status);
  const day = (date: string) => formatDayRange(date, date, lang);
  return [
    { title: t("next.placed"), detail: t("next.placedDetail"), state: "done" },
    {
      title: t(paid ? "next.paid" : "next.paying"),
      detail: t(paid ? "next.paidDetail" : "next.payingDetail"),
      state: paid ? "done" : "current",
    },
    {
      title: t("next.sent"),
      detail: !estimate
        ? t("next.sentUnknown")
        : t(estimate.dispatchToday ? "next.sentToday" : "next.sentOn", {
            date: day(estimate.dispatchDate),
          }),
      state: sent ? "done" : paid ? "current" : "upcoming",
    },
    {
      title: t("next.arrives"),
      detail:
        estimate && method
          ? t("next.arrivesDetail", {
              range: formatDayRange(estimate.earliest, estimate.latest, lang),
              method: t(`method.${method}`),
            })
          : t("next.arrivesUnknown"),
      state: status === "DELIVERED" ? "done" : "upcoming",
    },
  ];
}
