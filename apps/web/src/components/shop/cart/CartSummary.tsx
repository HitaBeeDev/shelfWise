"use client";

import type { Cart } from "@shelfwise/shared";
import Link from "next/link";

import { PriceTag } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

/** Subtotal + checkout. Shipping and the VAT line are worked out at checkout. */
export function CartSummary({ cart, onNavigate }: { cart: Cart; onNavigate?: () => void }) {
  const canCheckout = cart.itemCount > 0;
  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <span className="text-sm text-ink-muted">
          Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "book" : "books"})
        </span>
        <PriceTag cents={cart.subtotalCents} />
      </div>
      <p className="text-xs text-ink-muted">
        Free standard shipping from 25,00 €. Shipping is added at checkout.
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
        <span aria-disabled className={buttonClasses({ size: "lg", className: "w-full" })}>
          Go to checkout
        </span>
      )}
    </div>
  );
}
