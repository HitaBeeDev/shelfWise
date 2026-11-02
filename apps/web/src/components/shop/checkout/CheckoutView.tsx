"use client";

import type { CheckoutInput } from "@shelfwise/shared";
import Link from "next/link";
import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCartView } from "@/lib/queries/cart";
import { FORMAT_LABEL, routes } from "@/lib/routes";

import { CheckoutForm } from "./CheckoutForm";

/** Checkout page body: guards (empty / sold-out cart), the steps, and the cart beside them. */
export function CheckoutView() {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const [, setDetails] = useState<CheckoutInput | null>(null);

  if (isPending) return <Skeleton className="h-96 w-full" />;
  if (isError || !cart) {
    return (
      <ErrorState error={error} title="Couldn't load your cart" onRetry={() => void refetch()} />
    );
  }
  if (cart.items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        description="Add a book before checking out."
        action={
          <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
            Browse books
          </Link>
        }
      />
    );
  }
  if (cart.items.some((i) => i.notice === "OUT_OF_STOCK")) {
    return (
      <EmptyState
        title="Something in your cart sold out"
        description="Remove the sold-out book from your cart, then come back to check out."
        action={
          <Link href={routes.cart()} className={buttonClasses({ variant: "secondary" })}>
            Back to cart
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <CheckoutForm subtotalCents={cart.subtotalCents} onComplete={setDetails} />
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
        <div className="flex justify-between border-t border-line pt-3 text-sm">
          <span className="text-ink-muted">Subtotal</span>
          <span className="font-medium tabular-nums">{formatCents(cart.subtotalCents)}</span>
        </div>
        <Link
          href={routes.cart()}
          className="text-sm text-accent underline-offset-4 hover:underline"
        >
          Edit cart
        </Link>
      </aside>
    </div>
  );
}
