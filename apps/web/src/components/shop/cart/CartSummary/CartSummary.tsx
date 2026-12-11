"use client";

import { type Cart, orderTotals, SHIPPING } from "@shelfwise/shared";
import { useId } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { Arrow } from "../../home/Arrow";
import { FreeShippingProgress } from "../FreeShippingProgress";
import type { CartLayout } from "./CartSummary.types";
import { SoldOutReason } from "./SoldOutReason";
import { SummaryTotals } from "./SummaryTotals";

/**
 * Same rule as checkout and the API (`orderTotals`), so the number doesn't change on the
 * way. No country picker: Germany, Austria and Switzerland share the rates.
 */
export function CartSummary({
  cart,
  layout,
  onNavigate,
}: {
  cart: Cart;
  /** Line ids differ per layout because the drawer can be open on /cart. */
  layout: CartLayout;
  onNavigate?: () => void;
}) {
  const soldOutLines = cart.items.filter((i) => i.notice === "OUT_OF_STOCK");
  const soldOut = soldOutLines.length;
  const t = useT();
  const reasonId = useId();
  // Sold-out books block checkout: the order would fail, and the reader should decide.
  const canCheckout = cart.itemCount > 0 && soldOut === 0;
  const totals = orderTotals(cart.subtotalCents, "STANDARD");
  const drawer = layout === "drawer";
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
      <SummaryTotals itemCount={cart.itemCount} totals={totals} drawer={drawer} />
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
            <SoldOutReason id={reasonId} soldOutLines={soldOutLines} layout={layout} />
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
