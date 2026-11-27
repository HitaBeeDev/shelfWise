"use client";

import { type Cart, SHIPPING } from "@shelfwise/shared";

import { formatCents, PriceTag } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { FreeShippingProgress } from "./FreeShippingProgress";

/** Subtotal + checkout. Shipping and the VAT line are worked out at checkout. */
export function CartSummary({ cart, onNavigate }: { cart: Cart; onNavigate?: () => void }) {
  const soldOut = cart.items.filter((i) => i.notice === "OUT_OF_STOCK").length;
  const t = useT();
  // Sold-out books block checkout: the order would fail, and the reader should decide.
  const canCheckout = cart.itemCount > 0 && soldOut === 0;
  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <span className="text-sm text-ink-muted">
          {t(cart.itemCount === 1 ? "summary.subtotal.one" : "summary.subtotal.other", {
            count: cart.itemCount,
          })}
        </span>
        <PriceTag cents={cart.subtotalCents} />
      </div>
      {cart.itemCount > 0 && <FreeShippingProgress subtotalCents={cart.subtotalCents} />}
      <p className="text-xs text-ink-muted">
        {t("summary.shippingNote", {
          free: formatCents(SHIPPING.STANDARD.freeFromCents),
          express: formatCents(SHIPPING.EXPRESS.cents),
        })}
      </p>
      {canCheckout ? (
        <Link
          href={routes.checkout()}
          onClick={onNavigate}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {t("summary.checkout")}
        </Link>
      ) : (
        <>
          <span aria-disabled className={buttonClasses({ size: "lg", className: "w-full" })}>
            {t("summary.checkout")}
          </span>
          {soldOut > 0 && (
            <p className="text-center text-sm text-danger">
              {t(soldOut === 1 ? "summary.removeSoldOut.one" : "summary.removeSoldOut.other")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
