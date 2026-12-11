"use client";

import { amountDue, type OrderTotals, type ShippingMethod } from "@shelfwise/shared";

import { VatLine } from "@/components/shop/VatLine";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Money } from "./Money";

/** Shared by the sidebar and the review step's receipt. */
export function OrderTotalsList({
  totals,
  method,
  promoCode,
  updating = false,
  className,
}: {
  totals: OrderTotals;
  method: ShippingMethod;
  promoCode?: string;
  updating?: boolean;
  className?: string;
}) {
  const t = useT();
  const due = amountDue(totals);
  return (
    <dl
      aria-busy={updating || undefined}
      className={cn(
        "grid gap-2 border-t border-line pt-4 text-sm transition-opacity duration-(--motion-fast)",
        updating && "opacity-55",
        className,
      )}
    >
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t("common.subtotal")}</dt>
        <dd className="tabular-nums">
          <Money cents={totals.subtotalCents} />
        </dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t(`method.${method}`)}</dt>
        <dd className="tabular-nums">
          {totals.shippingCents === 0 ? t("common.free") : <Money cents={totals.shippingCents} />}
        </dd>
      </div>
      {totals.shippingDiscountCents > 0 && (
        <div className="flex justify-between">
          <dt className="text-ink-muted">
            {t("orderSummary.discount")}
            {promoCode ? ` (${promoCode})` : ""}
          </dt>
          <dd className="tabular-nums">
            −<Money cents={totals.shippingDiscountCents} />
          </dd>
        </div>
      )}
      <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-medium text-ink">{t("common.total")}</dt>
        <dd className="text-[1.875rem] leading-none font-medium tracking-[-0.03em] text-ink tabular-nums">
          <Money cents={totals.totalCents} />
        </dd>
      </div>
      <VatLine vatCents={totals.vatCents} />
      {totals.giftCardCents > 0 && (
        <>
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t("orderSummary.giftCards")}</dt>
            <dd className="tabular-nums">
              −<Money cents={totals.giftCardCents} />
            </dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="font-medium text-ink">{t("orderSummary.due")}</dt>
            <dd className="font-medium tabular-nums">
              <Money cents={due} />
            </dd>
          </div>
        </>
      )}
      {updating && (
        <p role="status" className="text-xs text-ink-muted">
          {t("orderSummary.updating")}
        </p>
      )}
    </dl>
  );
}
