import { deliveryEstimate } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate/format-day-range";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";

export const weekday = {
  en: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" }),
  de: new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", weekday: "short" }),
};

/**
 * The same rule as the book page (`deliveryEstimate`).
 */
export function resultDeliveryLine(now: Date, lang: Locale = "en"): string {
  const t = getT(lang);
  const { dispatchToday, dispatchDate, earliest, latest } = deliveryEstimate(now, "STANDARD");
  const ships = dispatchToday
    ? t("search.delivery.today")
    : weekday[lang].format(new Date(`${dispatchDate}T12:00:00Z`));
  return t("search.delivery", { ships, range: formatDayRange(earliest, latest, lang) });
}
