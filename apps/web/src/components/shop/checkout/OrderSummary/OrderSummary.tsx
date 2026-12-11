"use client";

import { type Cart, type CheckoutQuote, orderTotals, type ShippingMethod } from "@shelfwise/shared";
import { type ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { OrderItems } from "./OrderItems";
import { OrderTotalsList } from "./OrderTotalsList";

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-co-roll] { animation: co-roll 200ms ${EASE} backwards; }
}
@keyframes co-roll { from { opacity: 0; translate: 0 0.45em; } }
`;

/**
 * While the server re-prices a code the numbers dim; they never show a guess. The server
 * recomputes the same numbers at payment.
 */
export function OrderSummary({
  cart,
  method,
  quote,
  updating = false,
  codes,
}: {
  cart: Cart;
  method: ShippingMethod;
  /** With a promo code or gift cards: the server's quote. */
  quote?: CheckoutQuote;
  /** The server is re-pricing: the totals shown are the last confirmed ones. */
  updating?: boolean;
  codes?: ReactNode;
}) {
  const totals = quote?.totals ?? orderTotals(cart.subtotalCents, method);
  const t = useT();
  const count = cart.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <aside
      aria-label={t("orderSummary.label")}
      className="grid h-fit content-start gap-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1"
    >
      <style href="checkout-money" precedence="default">
        {CSS}
      </style>
      <header className="flex items-baseline justify-between gap-4 border-b border-ink pb-3">
        <h2 className="text-base font-medium">{t("orderSummary.label")}</h2>
        <span className="text-sm text-ink-muted tabular-nums">
          {t(count === 1 ? "orderSummary.books.one" : "orderSummary.books.other", { count })}
        </span>
      </header>
      <OrderItems items={cart.items} />
      <OrderTotalsList
        totals={totals}
        method={method}
        promoCode={quote?.promo?.code}
        updating={updating}
      />

      {codes}

      <Link
        href={routes.cart()}
        className="justify-self-start text-sm text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
      >
        {t("orderSummary.editCart")}
      </Link>
    </aside>
  );
}
