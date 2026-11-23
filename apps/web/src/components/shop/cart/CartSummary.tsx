"use client";

import { type Cart, SHIPPING } from "@shelfwise/shared";
import Link from "next/link";

import { formatCents, PriceTag } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

import { FreeShippingProgress } from "./FreeShippingProgress";

/** Subtotal + checkout. Shipping and the VAT line are worked out at checkout. */
export function CartSummary({ cart, onNavigate }: { cart: Cart; onNavigate?: () => void }) {
  const soldOut = cart.items.filter((i) => i.notice === "OUT_OF_STOCK").length;
  // Sold-out books block checkout: the order would fail, and the reader should decide.
  const canCheckout = cart.itemCount > 0 && soldOut === 0;
  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <span className="text-sm text-ink-muted">
          Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "book" : "books"})
        </span>
        <PriceTag cents={cart.subtotalCents} />
      </div>
      {cart.itemCount > 0 && <FreeShippingProgress subtotalCents={cart.subtotalCents} />}
      <p className="text-xs text-ink-muted">
        Free standard shipping from {formatCents(SHIPPING.STANDARD.freeFromCents)}; express is
        always {formatCents(SHIPPING.EXPRESS.cents)}. Shipping is added at checkout.
      </p>
      {canCheckout ? (
        <Link
          href={routes.checkout()}
          onClick={onNavigate}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          Go to checkout
        </Link>
      ) : (
        <>
          <span aria-disabled className={buttonClasses({ size: "lg", className: "w-full" })}>
            Go to checkout
          </span>
          {soldOut > 0 && (
            <p className="text-center text-sm text-danger">
              Remove the sold-out {soldOut === 1 ? "book" : "books"} to check out.
            </p>
          )}
        </>
      )}
    </div>
  );
}
