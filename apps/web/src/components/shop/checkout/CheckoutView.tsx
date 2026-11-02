"use client";

import type { CheckoutInput, ShippingMethod } from "@shelfwise/shared";
import Link from "next/link";
import { useState } from "react";

import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCartView } from "@/lib/queries/cart";
import { routes } from "@/lib/routes";

import { CheckoutForm } from "./CheckoutForm";
import { OrderSummary } from "./OrderSummary";

/** Checkout page body: guards (empty / sold-out cart), the steps, and the cart beside them. */
export function CheckoutView() {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const [, setDetails] = useState<CheckoutInput | null>(null);
  const [method, setMethod] = useState<ShippingMethod>("STANDARD");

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
      <CheckoutForm
        subtotalCents={cart.subtotalCents}
        onMethodChange={setMethod}
        onComplete={setDetails}
      />
      <OrderSummary cart={cart} method={method} />
    </div>
  );
}
