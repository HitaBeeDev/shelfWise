"use client";

import {
  amountDue,
  type Cart,
  type CheckoutQuote,
  orderTotals,
  type ShippingMethod,
} from "@shelfwise/shared";
import Link from "next/link";
import type { ReactNode } from "react";

import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { VatLine } from "@/components/shop/VatLine";
import { FORMAT_LABEL, routes } from "@/lib/routes";

const METHOD_LABEL: Record<ShippingMethod, string> = {
  STANDARD: "Standard shipping",
  EXPRESS: "Express shipping",
};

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
  const due = amountDue(totals);

  return (
    <aside
      aria-label="Your order"
      className="grid h-fit gap-4 rounded-md border border-line bg-surface p-5 shadow-sm lg:sticky lg:top-24"
    >
      <h2 className="font-serif text-xl">Your order</h2>
      <ul className="grid gap-3 text-sm">
        {cart.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate text-ink">
                {item.quantity} × {item.product.title}
              </span>
              <span className="text-xs text-ink-muted">{FORMAT_LABEL[item.product.format]}</span>
              <GiftNote gift={item.gift} className="mt-1" />
            </span>
            <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
          </li>
        ))}
      </ul>

      <dl className="grid gap-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd className="tabular-nums">{formatCents(totals.subtotalCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-muted">{METHOD_LABEL[method]}</dt>
          <dd className="tabular-nums">
            {totals.shippingCents === 0 ? "Free" : formatCents(totals.shippingCents)}
          </dd>
        </div>
        {totals.shippingDiscountCents > 0 && (
          <div className="flex justify-between text-success">
            <dt>Shipping discount{quote?.promo ? ` (${quote.promo.code})` : ""}</dt>
            <dd className="tabular-nums">−{formatCents(totals.shippingDiscountCents)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-medium text-ink">Total</dt>
          <dd className="font-serif text-2xl font-semibold text-ink tabular-nums">
            {formatCents(totals.totalCents)}
          </dd>
        </div>
        <VatLine vatCents={totals.vatCents} />
        {totals.giftCardCents > 0 && (
          <>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Paid with gift cards</dt>
              <dd className="tabular-nums">−{formatCents(totals.giftCardCents)}</dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="font-medium text-ink">To pay now</dt>
              <dd className="font-semibold tabular-nums">{formatCents(due)}</dd>
            </div>
          </>
        )}
      </dl>

      {codes}

      <Link href={routes.cart()} className="text-sm text-accent underline-offset-4 hover:underline">
        Edit cart
      </Link>
    </aside>
  );
}
