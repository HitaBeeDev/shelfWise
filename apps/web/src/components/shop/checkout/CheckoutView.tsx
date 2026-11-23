"use client";

import type { CheckoutInput, CheckoutResponse, ShippingMethod } from "@shelfwise/shared";
import Link from "next/link";
import { useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { rememberGuestDetails, rememberOrderSnapshot } from "@/lib/checkout-handoff";
import { useCartView } from "@/lib/queries/cart";
import { routes } from "@/lib/routes";

import { CheckoutForm } from "./CheckoutForm";
import { OrderSummary } from "./OrderSummary";
import { PaymentStep } from "./PaymentStep";

/** Checkout page body: guards (empty / sold-out cart), the steps, and the cart beside them. */
export function CheckoutView() {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const { status } = useUser();
  const [details, setDetails] = useState<CheckoutInput | null>(null);
  const [order, setOrder] = useState<CheckoutResponse | null>(null);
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
        onComplete={async (values) => {
          // ★ Creates the PENDING order + PaymentIntent. The server takes the books and
          // prices from the cart; nothing about money comes from this page.
          let created: CheckoutResponse;
          try {
            created = await endpoint("checkout.create", { body: values });
          } catch (error) {
            // ★ 409 = the stock re-check at checkout (CHECKLIST 14.3) found a book sold out
            // or short. Re-read the cart: the server lowers the quantity or marks the line
            // sold out, so the summary (or the sold-out screen) shows what to change, next
            // to the message the form puts above the button.
            if (error instanceof ApiError && error.statusCode === 409) void refetch();
            throw error;
          }
          // What the confirmation page shows (the status endpoint has no order details).
          rememberOrderSnapshot(created.orderNumber, {
            email: values.email,
            items: cart.items
              .filter((i) => i.notice !== "OUT_OF_STOCK")
              .map((i) => ({
                title: i.product.title,
                format: i.product.format,
                quantity: i.quantity,
                lineTotalCents: i.lineTotalCents,
                gift: i.gift,
              })),
            totals: created.totals,
          });
          if (status !== "authenticated") {
            // Prefills the "create an account" offer after the purchase.
            rememberGuestDetails(created.orderNumber, {
              email: values.email,
              name: (values.billingAddress ?? values.shippingAddress).fullName,
            });
          }
          setOrder(created);
          setDetails(values);
        }}
        onEditDetails={() => setOrder(null)}
        payment={
          order &&
          details && (
            <PaymentStep
              clientSecret={order.clientSecret}
              amountCents={order.totals.totalCents}
              currency="EUR"
              returnUrl={`${routes.checkoutConfirmation()}?order=${encodeURIComponent(order.orderNumber)}`}
              // Stripe gets the billing address: the separate one, else the shipping one.
              billingDetails={{
                email: details.email,
                name: (details.billingAddress ?? details.shippingAddress).fullName,
                address: details.billingAddress ?? details.shippingAddress,
              }}
            />
          )
        }
      />
      <OrderSummary cart={cart} method={method} />
    </div>
  );
}
