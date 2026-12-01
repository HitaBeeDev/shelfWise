"use client";

import {
  amountDue,
  type Cart,
  type CartItem,
  type CheckoutQuote,
  type OrderTotals,
  orderTotals,
  type ShippingMethod,
} from "@shelfwise/shared";
import type { ReactNode } from "react";

import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { VatLine } from "@/components/shop/VatLine";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * ★ The order at a glance: books, subtotal, shipping, total, and the 7% VAT *contained*
 * in that total ("darin enthalten"). Prices are gross by law, so VAT is shown, never added.
 * Uses the shared `orderTotals` rule; the server recomputes the same numbers at payment.
 */
export function OrderSummary({
  cart,
  method,
  quote,
  codes,
}: {
  cart: Cart;
  method: ShippingMethod;
  /** With a promo code or gift cards: the server's quote (CHECKLIST 25.8). */
  quote?: CheckoutQuote;
  /** The promo code / gift card panel. */
  codes?: ReactNode;
}) {
  const totals = quote?.totals ?? orderTotals(cart.subtotalCents, method);
  const t = useT();

  return (
    <aside
      aria-label={t("orderSummary.label")}
      className="grid h-fit gap-4 rounded-md border border-line bg-surface p-5 shadow-sm lg:sticky lg:top-24"
    >
      <h2 className="font-serif text-xl">{t("orderSummary.label")}</h2>
      <OrderItems items={cart.items} />
      <OrderTotalsList
        totals={totals}
        method={method}
        promoCode={quote?.promo?.code}
        className="border-t border-line pt-4"
      />

      {codes}

      <Link href={routes.cart()} className="text-sm text-accent underline-offset-4 hover:underline">
        {t("orderSummary.editCart")}
      </Link>
    </aside>
  );
}

/** The books: "2 × Title", the format, a gift note, the line total. */
export function OrderItems({ items }: { items: CartItem[] }) {
  const t = useT();
  return (
    <ul className="grid gap-3 text-sm">
      {items.map((item) => (
        <li key={item.id} className="flex justify-between gap-3">
          <span className="min-w-0">
            <span className="block truncate text-ink">
              {item.quantity} × {item.product.title}
            </span>
            <span className="text-xs text-ink-muted">
              {t(`format.${item.product.format}.label`)}
            </span>
            <GiftNote gift={item.gift} className="mt-1" />
          </span>
          <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Subtotal, shipping, any shipping discount, the total with the VAT it contains, and what
 * gift cards pay. The sidebar and the review step's receipt both use it.
 */
export function OrderTotalsList({
  totals,
  method,
  promoCode,
  className,
}: {
  totals: OrderTotals;
  method: ShippingMethod;
  promoCode?: string;
  className?: string;
}) {
  const t = useT();
  const due = amountDue(totals);
  return (
    <dl className={cn("grid gap-2 text-sm", className)}>
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t("common.subtotal")}</dt>
        <dd className="tabular-nums">{formatCents(totals.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-muted">{t(`method.${method}`)}</dt>
        <dd className="tabular-nums">
          {totals.shippingCents === 0 ? t("common.free") : formatCents(totals.shippingCents)}
        </dd>
      </div>
      {totals.shippingDiscountCents > 0 && (
        <div className="flex justify-between text-success">
          <dt>
            {t("orderSummary.discount")}
            {promoCode ? ` (${promoCode})` : ""}
          </dt>
          <dd className="tabular-nums">−{formatCents(totals.shippingDiscountCents)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-medium text-ink">{t("common.total")}</dt>
        <dd className="font-serif text-2xl font-semibold text-ink tabular-nums">
          {formatCents(totals.totalCents)}
        </dd>
      </div>
      <VatLine vatCents={totals.vatCents} />
      {totals.giftCardCents > 0 && (
        <>
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t("orderSummary.giftCards")}</dt>
            <dd className="tabular-nums">−{formatCents(totals.giftCardCents)}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="font-medium text-ink">{t("orderSummary.due")}</dt>
            <dd className="font-semibold tabular-nums">{formatCents(due)}</dd>
          </div>
        </>
      )}
    </dl>
  );
}
