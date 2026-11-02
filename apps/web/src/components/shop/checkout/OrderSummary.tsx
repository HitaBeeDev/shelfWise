"use client";

import { type Cart, orderTotals, type ShippingMethod } from "@shelfwise/shared";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag";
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
export function OrderSummary({ cart, method }: { cart: Cart; method: ShippingMethod }) {
  const totals = orderTotals(cart.subtotalCents, method);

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
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-medium text-ink">Total</dt>
          <dd className="font-serif text-2xl font-semibold text-ink tabular-nums">
            {formatCents(totals.totalCents)}
          </dd>
        </div>
        <div className="flex justify-between text-xs text-ink-muted">
          <dt>
            <span lang="de">darin enthalten 7% MwSt.</span>
            <span className="sr-only"> (includes 7% VAT)</span>
          </dt>
          <dd className="tabular-nums">{formatCents(totals.vatCents)}</dd>
        </div>
      </dl>

      <Link href={routes.cart()} className="text-sm text-accent underline-offset-4 hover:underline">
        Edit cart
      </Link>
    </aside>
  );
}
