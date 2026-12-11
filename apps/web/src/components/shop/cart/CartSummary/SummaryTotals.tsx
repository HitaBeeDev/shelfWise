"use client";

import type { orderTotals } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

interface SummaryTotalsProps {
  itemCount: number;
  totals: ReturnType<typeof orderTotals>;
  drawer: boolean;
}

export function SummaryTotals({ itemCount, totals, drawer }: SummaryTotalsProps) {
  const t = useT();
  return (
    <dl className="grid gap-1.5 text-sm">
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-ink-muted">
          {t(itemCount === 1 ? "summary.subtotal.one" : "summary.subtotal.other", {
            count: itemCount,
          })}
        </dt>
        <dd className="text-ink tabular-nums">{formatCents(totals.subtotalCents)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-ink-muted">{t("summary.standardShipping")}</dt>
        <dd className="text-ink tabular-nums">
          {totals.shippingCents === 0 ? t("common.free") : formatCents(totals.shippingCents)}
        </dd>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-4 border-t border-line pt-2.5">
        <dt className="font-medium text-ink">{t("summary.estimatedTotal")}</dt>
        <dd
          className={
            drawer
              ? "text-lg leading-[1.3] font-medium text-ink tabular-nums"
              : "font-serif text-xl font-semibold text-ink tabular-nums"
          }
        >
          {formatCents(totals.totalCents)}
        </dd>
      </div>
      <div className="text-right text-note text-ink-muted">
        <dt className="sr-only">{t("summary.vatIncluded")}</dt>
        <dd lang="de">inkl. 7% MwSt. ({formatCents(totals.vatCents)})</dd>
      </div>
    </dl>
  );
}
