"use client";

import {
  amountDue,
  type CheckoutInput,
  type CheckoutResponse,
  orderTotals,
  type ShippingMethod,
} from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { Arrow } from "@/components/shop/home/Arrow";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { rememberGuestDetails, rememberOrderSnapshot } from "@/lib/checkout-handoff";
import { useCartView } from "@/lib/queries/cart";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { actionArrow, stepAction } from "./checkout-styles";
import { CheckoutForm } from "./CheckoutForm";
import { type CheckoutCodes, CodesPanel, hasCodes, NO_CODES } from "./CodesPanel";
import { MobileSummaryBar } from "./MobileSummaryBar";
import { OrderSummary } from "./OrderSummary";
import { PaymentStep } from "./PaymentStep";

/** Checkout page body: guards (empty / sold-out cart), the steps, and the cart beside them. */
export function CheckoutView() {
  const { cart, isPending, isError, error, refetch } = useCartView();
  const { status, user } = useUser();
  const [details, setDetails] = useState<CheckoutInput | null>(null);
  const [order, setOrder] = useState<CheckoutResponse | null>(null);
  const [method, setMethod] = useState<ShippingMethod>("STANDARD");
  // ★ Promo code, gift cards, store credit (CHECKLIST 25.8): priced by the server's quote.
  const [codes, setCodes] = useState<CheckoutCodes>(NO_CODES);
  const t = useT();
  const wallet = useQuery({
    queryKey: paymentKeys.wallet(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
  const quoteInput = { shippingMethod: method, ...codes };
  const quote = useQuery({
    queryKey: paymentKeys.quote({ ...quoteInput, subtotal: cart?.subtotalCents }),
    queryFn: ({ signal }) => endpoint("checkout.quote", { body: quoteInput, signal }),
    enabled: hasCodes(codes) && Boolean(cart?.items.length),
    placeholderData: keepPreviousData,
  });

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

  const summary = (
    <OrderSummary
      cart={cart}
      method={method}
      quote={hasCodes(codes) ? quote.data : undefined}
      // Re-pricing a code: the last confirmed totals, dimmed, never a guess.
      updating={hasCodes(codes) && quote.isFetching}
      codes={
        <CodesPanel
          codes={codes}
          onChange={setCodes}
          quote={quote.data}
          storeCreditCents={wallet.data?.storeCreditCents ?? 0}
          locked={order !== null}
        />
      }
    />
  );
  const totals =
    (hasCodes(codes) ? quote.data?.totals : undefined) ?? orderTotals(cart.subtotalCents, method);

  return (
    // The steps (~64%) and the order beside them (~36%), on one hairline, no cards.
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(20rem,1fr)] lg:gap-0">
      <MobileSummaryBar dueCents={amountDue(totals)}>{summary}</MobileSummaryBar>
      <div className="min-w-0 lg:pr-12 xl:pr-16">
        <CheckoutForm
          subtotalCents={cart.subtotalCents}
          items={cart.items}
          totals={totals}
          promoCode={hasCodes(codes) ? quote.data?.promo?.code : undefined}
          onMethodChange={setMethod}
          onComplete={async (values) => {
            // ★ Creates the PENDING order + PaymentIntent. The server takes the books and
            // prices from the cart; nothing about money comes from this page.
            let created: CheckoutResponse;
            try {
              created = await endpoint("checkout.create", {
                body: {
                  ...values,
                  promoCode: codes.promoCode,
                  giftCardCodes: codes.giftCardCodes,
                  useStoreCredit: codes.useStoreCredit,
                },
              });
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
              shippingMethod: values.shippingMethod,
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
          paymentProvider={order?.paymentProvider}
          payment={
            order &&
            details && (
              <PaymentStep
                provider={order.paymentProvider}
                clientSecret={order.clientSecret}
                // What gift cards don't pay.
                amountCents={amountDue(order.totals)}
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
      </div>
      <div className="hidden lg:block lg:border-l lg:border-line lg:pl-10 xl:pl-12">{summary}</div>
    </div>
  );
}

/** Nothing to check out: two lines and the way on, left-aligned, no card. */
function PlainState({
  title,
  hint,
  href,
  action,
}: {
  title: string;
  hint: string;
  href: string;
  action: string;
}) {
  return (
    <div className="grid justify-items-start gap-1 border-t border-ink py-6">
      <p className="text-lg font-medium">{title}</p>
      <p className="text-ink-muted">{hint}</p>
      <Link href={href} className={cn(stepAction(), "mt-4")}>
        {action}
        <Arrow className={actionArrow} />
      </Link>
    </div>
  );
}
