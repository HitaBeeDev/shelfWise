"use client";

import { GiftNote } from "@/components/shop/gift/GiftNote/GiftNote";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { VatLine } from "@/components/shop/VatLine";
import { useT } from "@/i18n/client/use-t";
import type { OrderSnapshot } from "@/lib/checkout-handoff/checkout-handoff.types";

export function ConfirmationItems({ order }: { order: OrderSnapshot }) {
  const t = useT();
  return (
    <section
      aria-labelledby="order-items"
      className="grid gap-4 rounded-md border border-line bg-surface p-5"
    >
      <h2 id="order-items" className="font-serif text-xl">
        {t("confirm.books")}
      </h2>
      <ul className="grid gap-3 text-sm">
        {order.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span>
              <span className="text-ink">
                {item.quantity} × {item.title}
              </span>
              <span className="block text-xs text-ink-muted">
                {t(`format.${item.format}.label`)}
              </span>
              <GiftNote gift={item.gift ?? null} className="mt-1" />
            </span>
            <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-muted">{t("common.shipping")}</dt>
          <dd className="tabular-nums">
            {order.totals.shippingCents === 0
              ? t("common.free")
              : formatCents(order.totals.shippingCents)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="font-medium">{t("common.total")}</dt>
          <dd className="font-serif text-2xl font-semibold tabular-nums">
            {formatCents(order.totals.totalCents)}
          </dd>
        </div>
        <VatLine vatCents={order.totals.vatCents} />
      </dl>
    </section>
  );
}
