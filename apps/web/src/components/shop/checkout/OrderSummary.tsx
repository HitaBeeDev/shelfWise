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
import { type ReactNode, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { VatLine } from "@/components/shop/VatLine";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-co-roll] { animation: co-roll 200ms ${EASE} backwards; }
}
@keyframes co-roll { from { opacity: 0; translate: 0 0.45em; } }
`;

/**
 * An amount that changes by rolling up (200ms): the new value rises in, keyed on the
 * value, so only real values are ever shown. The first render doesn't roll.
 */
export function Money({ cents, className }: { cents: number; className?: string }) {
  const [first] = useState(cents);
  return (
    <span className={cn("inline-block overflow-hidden align-bottom", className)}>
      <span key={cents} data-co-roll={cents === first ? undefined : ""} className="inline-block">
        {formatCents(cents)}
      </span>
    </span>
  );
}

/**
 * ★ The order at a glance, flat on the paper beside the steps: "Your order" with the real
 * number of books, each book with its small cover, format, quantity and line total, then
 * subtotal, shipping, any discount, the total (30px, medium, rolling to a new value) with
 * the VAT it contains ("darin enthalten"; prices are gross by law, VAT is shown, never
 * added), what gift cards pay, and the codes. Sticky on wide screens, scrolling inside
 * itself if taller than the window. While the server re-prices a code the numbers dim
 * and say so; they never show a guess. Uses the shared `orderTotals` rule; the server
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
  /** With a promo code or gift cards: the server's quote (CHECKLIST 25.8). */
  quote?: CheckoutQuote;
  /** The server is re-pricing: the totals shown are the last confirmed ones. */
  updating?: boolean;
  /** The promo code / gift card panel. */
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

/** The books: a small cover, the title, format and quantity, a gift note, the line total. */
export function OrderItems({ items }: { items: CartItem[] }) {
  const t = useT();
  return (
    <ul className="grid">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-start gap-3 border-b border-line py-3 first:pt-0 last:border-0"
        >
          <div className="w-10 shrink-0">
            <BookCover
              title={item.product.title}
              authorNames={item.product.authorNames}
              coverId={item.product.coverId}
              imageUrl={item.product.coverUrl}
              genreSlug={item.product.genre.slug}
              sizes="40px"
              coverSize="M"
            />
          </div>
          <span className="grid min-w-0 flex-1 gap-0.5 text-sm">
            <span className="line-clamp-2 text-ink">{item.product.title}</span>
            <span className="text-xs text-ink-muted">
              {t(`format.${item.product.format}.label`)}
              {" · "}
              {t("orderSummary.qty", { count: item.quantity })}
            </span>
            <GiftNote gift={item.gift} className="mt-1" />
          </span>
          <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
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
