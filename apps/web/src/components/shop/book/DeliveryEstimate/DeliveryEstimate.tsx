"use client";

import { useLang } from "@/i18n/client/use-lang";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { useCurrentMinute } from "@/lib/use-current-minute/use-current-minute";

import { deliveryLines } from "./delivery-lines";

/**
 */
export function DeliveryEstimate({ stock }: { stock: number }) {
  // The page is cached, so the date is worked out in the browser, and again each minute.
  const minute = useCurrentMinute();
  const lang = useLang();
  const t = useT();
  const rich = useRich();
  if (stock === 0) return null;

  // Same height before and after hydration, so nothing below jumps.
  if (minute === null) return <div aria-hidden className="h-10" />;

  const lines = deliveryLines(new Date(minute), lang);
  return (
    <div className="grid min-h-10 content-center text-sm text-pretty">
      <p className="text-ink">
        {rich(
          "delivery.arrives",
          { b: <strong className="font-semibold" /> },
          { order: lines.order, range: lines.standard },
        )}
      </p>
      <p className="text-ink-muted">{t("delivery.express", { range: lines.express })}</p>
    </div>
  );
}
