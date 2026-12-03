"use client";

import { type Cart, orderTotals, SHIPPING } from "@shelfwise/shared";
import { useId } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { Link, useRich, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { Arrow } from "../home/Arrow";
import { FreeShippingProgress } from "./FreeShippingProgress";

/**
 * The cart's costs before checkout: subtotal, standard shipping and the estimated total
 * with the VAT it includes, by the same rule as checkout and the API (`orderTotals`), so
 * the number doesn't change on the way. Germany, Austria and Switzerland share the rates,
 * so there's no country to pick here. "Estimated": express shipping, promo codes and gift
 * cards are chosen at checkout.
 */
export function CartSummary({
  cart,
  layout,
  onNavigate,
}: {
  cart: Cart;
  /** Which list of lines this sums up (their ids differ: the drawer can be open on /cart). */
  layout: CartLayout;
  onNavigate?: () => void;
}) {
  const soldOutLines = cart.items.filter((i) => i.notice === "OUT_OF_STOCK");
  const soldOut = soldOutLines.length;
  const t = useT();
  const rich = useRich();
  const reasonId = useId();
  /** Scroll the (first) sold-out line into view and put focus on it. */
  const showSoldOut = () => {
    const first = soldOutLines[0];
    const line = first && document.getElementById(cartLineId(layout, first.id));
    line?.scrollIntoView({ block: "center", behavior: "smooth" });
    line?.focus({ preventScroll: true });
  };
  // Sold-out books block checkout: the order would fail, and the reader should decide.
  const canCheckout = cart.itemCount > 0 && soldOut === 0;
  const totals = orderTotals(cart.subtotalCents, "STANDARD");
  const drawer = layout === "drawer";
  // In the drawer: the one lime button, rectangular, 50px, its arrow moving on hover.
  const checkoutClass = drawer
    ? "group/checkout flex h-[3.125rem] w-full items-center justify-between gap-4 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 motion-reduce:transition-none"
    : buttonClasses({ size: "lg", className: "w-full" });
  const checkoutLabel = drawer ? (
    <>
      {t("summary.checkout")}
      <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/checkout:translate-x-1 motion-reduce:transition-none" />
    </>
  ) : (
    t("summary.checkout")
  );
  return (
    <div className={drawer ? "grid gap-3" : "grid gap-4"}>
      <dl className="grid gap-1.5 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink-muted">
            {t(cart.itemCount === 1 ? "summary.subtotal.one" : "summary.subtotal.other", {
              count: cart.itemCount,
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
          <dd lang="de">
            <Link
              href={routes.prices()}
              className="relative z-10 underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current"
            >
              inkl. 7% MwSt.
            </Link>{" "}
            ({formatCents(totals.vatCents)})
          </dd>
        </div>
      </dl>
      {cart.itemCount > 0 && <FreeShippingProgress subtotalCents={cart.subtotalCents} />}
      {/* The drawer keeps to the costs; the express note is on the cart page and checkout. */}
      {!drawer && (
        <p className="text-note text-ink-muted">
          {t("summary.shippingNote", { express: formatCents(SHIPPING.EXPRESS.cents) })}
        </p>
      )}
      {canCheckout ? (
        <Link href={routes.checkout()} onClick={onNavigate} className={checkoutClass}>
          {checkoutLabel}
        </Link>
      ) : (
        <>
          {/* The reason first, so it's read before the button it explains. */}
          {soldOut > 0 && (
            <p id={reasonId} className="text-sm text-danger">
              {rich(soldOut === 1 ? "summary.removeSoldOut.one" : "summary.removeSoldOut.other", {
                link: (
                  <button
                    type="button"
                    onClick={showSoldOut}
                    className="rounded-xs font-medium underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                ),
              })}
            </p>
          )}
          <span
            aria-disabled
            aria-describedby={soldOut > 0 ? reasonId : undefined}
            className={checkoutClass}
          >
            {checkoutLabel}
          </span>
        </>
      )}
    </div>
  );
}

export type CartLayout = "page" | "drawer";

/** The DOM id of a cart line in one layout. */
export const cartLineId = (layout: CartLayout, itemId: string) => `cart-${layout}-${itemId}`;
