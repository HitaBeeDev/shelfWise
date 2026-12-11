"use client";

import type { Order } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

export function OrderPanelTotals({ order }: { order: Order }) {
  const t = useT();
  return (
    <dl className="grid gap-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t("common.subtotal")}</dt>
        <dd className="tabular-nums">{formatCents(order.totals.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t(`method.${order.shippingMethod}`)}</dt>
        <dd className="tabular-nums">
          {order.totals.shippingCents === 0
            ? t("common.free")
            : formatCents(order.totals.shippingCents)}
        </dd>
      </div>
      {order.totals.shippingDiscountCents > 0 && (
        <div className="flex justify-between">
          <dt className="text-ink-muted">{t("orderDetail.discount")}</dt>
          <dd className="tabular-nums">−{formatCents(order.totals.shippingDiscountCents)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-ink/20 pt-1.5">
        <dt className="font-medium">{t("common.total")}</dt>
        <dd className="text-base font-medium tabular-nums">
          {formatCents(order.totals.totalCents)}
        </dd>
      </div>
    </dl>
  );
}
