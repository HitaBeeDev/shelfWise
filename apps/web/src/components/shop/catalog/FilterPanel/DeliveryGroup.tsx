"use client";

import { deliveryEstimate } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate/format-day-range";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { useCurrentMinute } from "@/lib/use-current-minute/use-current-minute";

import { RadioGroup } from "./RadioGroup";

/**
 * Every book in stock ships on the same rule, so the only choice is in stock or not. The
 * date is the browser's because the page is cached.
 */
export function DeliveryGroup() {
  const minute = useCurrentMinute();
  const lang = useLang();
  const t = useT();
  let arrives = t("filter.readyToShip");
  if (minute !== null) {
    const { latest } = deliveryEstimate(new Date(minute), "STANDARD");
    arrives = t("filter.arrivesBy", { date: formatDayRange(latest, latest, lang) });
  }
  return (
    <RadioGroup
      legend="filter.delivery"
      open
      options={[
        { label: <>{arrives}</>, params: { inStock: undefined } },
        { label: "filter.anyTime", params: { inStock: "false" } },
      ]}
    />
  );
}
