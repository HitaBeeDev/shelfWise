"use client";

import { deliveryEstimate, type ShippingMethod } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate/format-day-range";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { useCurrentMinute } from "@/lib/use-current-minute/use-current-minute";

/** Only books in stock reach checkout, so the book page's estimate applies. */
export function ArrivalSummary({ method, now }: { method: ShippingMethod; now?: number }) {
  const t = useT();
  const lang = useLang();
  const minute = useCurrentMinute();
  const at = now ?? minute;
  const estimate = at === null ? null : deliveryEstimate(new Date(at), method);
  if (!estimate) return t(`method.${method}`);
  return (
    <>
      {formatDayRange(estimate.earliest, estimate.latest, lang)}
      <span className="text-ink-muted">
        {" "}
        · {t(`method.${method}`)} · {t("review.simulated")}
      </span>
    </>
  );
}
