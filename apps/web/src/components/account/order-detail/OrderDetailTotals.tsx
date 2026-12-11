"use client";

import { amountDue, type Order } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { VatLine } from "@/components/shop/VatLine";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

export function OrderDetailTotals({ order }: { order: Order }) {
  const t = useT();
  const localize = useLocalizeMessage();
  const { totals } = order;
  return (
    <dl className="grid gap-2 rounded-md border border-line p-4 text-sm">
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t("common.subtotal")}</dt>
        <dd className="tabular-nums">{formatCents(totals.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t(`method.${order.shippingMethod}`)}</dt>
        <dd className="tabular-nums">
          {totals.shippingCents === 0 ? t("common.free") : formatCents(totals.shippingCents)}
        </dd>
      </div>
      {totals.shippingDiscountCents > 0 && (
        <div className="flex justify-between">
          <dt className="text-ink-muted">
            {t("orderDetail.discount")}
            {order.promoCode ? ` (${order.promoCode})` : ""}
          </dt>
          <dd className="tabular-nums">−{formatCents(totals.shippingDiscountCents)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-line pt-2">
        <dt className="font-medium">{t("common.total")}</dt>
        <dd className="font-serif text-xl font-semibold tabular-nums">
          {formatCents(totals.totalCents)}
        </dd>
      </div>
      <VatLine vatCents={order.totals.vatCents} />
      {totals.giftCardCents > 0 && (
        <div className="flex justify-between">
          <dt className="text-ink-muted">{t("orderDetail.giftCards")}</dt>
          <dd className="tabular-nums">{formatCents(totals.giftCardCents)}</dd>
        </div>
      )}
      {order.payment && amountDue(totals) > 0 && (
        <div className="flex justify-between">
          <dt className="text-ink-muted">
            {t("orderDetail.paidWith", { method: localize(order.payment.label) })}
          </dt>
          <dd className="tabular-nums">{formatCents(amountDue(totals))}</dd>
        </div>
      )}
    </dl>
  );
}
