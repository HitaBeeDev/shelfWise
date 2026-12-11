"use client";

import type { CheckoutInput, CheckoutResponse } from "@shelfwise/shared";
import { useState } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client/use-t";
import { useCartView } from "@/lib/queries/cart/use-cart-view";
import { routes } from "@/lib/routes";

import { CheckoutLayout } from "./CheckoutLayout";
import { PlainState } from "./PlainState";
import { useCheckoutQuote } from "./use-checkout-quote";

export function CheckoutView() {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const [details, setDetails] = useState<CheckoutInput | null>(null);
  const [order, setOrder] = useState<CheckoutResponse | null>(null);
  const t = useT();
  const pricing = useCheckoutQuote(cart);

  if (isPending) {
    return (
      <div className="grid gap-10 pt-2 lg:grid-cols-[minmax(0,1.75fr)_minmax(20rem,1fr)]">
        <Skeleton className="h-96 w-full rounded-none" />
        <Skeleton className="hidden h-80 w-full rounded-none lg:block" />
      </div>
    );
  }
  if (isError || !cart) {
    return (
      <ErrorState error={error} title={t("checkout.cartError")} onRetry={() => void refetch()} />
    );
  }
  if (cart.items.length === 0) {
    return (
      <PlainState
        title={t("checkout.empty")}
        hint={t("checkout.emptyHint")}
        href={routes.books()}
        action={t("checkout.browse")}
      />
    );
  }
  if (cart.items.some((i) => i.notice === "OUT_OF_STOCK")) {
    return (
      <PlainState
        title={t("checkout.soldOut")}
        hint={t("checkout.soldOutHint")}
        href={routes.cart()}
        action={t("checkout.backToCart")}
      />
    );
  }
  return (
    <CheckoutLayout
      cart={cart}
      pricing={pricing}
      order={order}
      details={details}
      onCreated={(created, values) => {
        setOrder(created);
        setDetails(values);
      }}
      onEditDetails={() => setOrder(null)}
      refetchCart={() => void refetch()}
    />
  );
}
