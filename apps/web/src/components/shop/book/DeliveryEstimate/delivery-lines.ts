import { deliveryEstimate, DISPATCH_CUTOFF_HOUR } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";

import { formatDayRange } from "./format-day-range";

export function deliveryLines(now: Date, lang: Locale = "en") {
  const t = getT(lang);
  const standard = deliveryEstimate(now, "STANDARD");
  const express = deliveryEstimate(now, "EXPRESS");
  return {
    order: standard.dispatchToday
      ? t("delivery.orderBy", { hour: DISPATCH_CUTOFF_HOUR })
      : t("delivery.orderToday"),
    standard: formatDayRange(standard.earliest, standard.latest, lang),
    express: formatDayRange(express.earliest, express.latest, lang),
  };
}
