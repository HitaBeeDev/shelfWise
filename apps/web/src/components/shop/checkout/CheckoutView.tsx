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
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { rememberGuestDetails, rememberOrderSnapshot } from "@/lib/checkout-handoff";
import { useCartView } from "@/lib/queries/cart";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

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

  if (isPending) return <Skeleton className="h-96 w-full" />;
  if (isError || !cart) {
    return (
      <ErrorState error={error} title={t("checkout.cartError")} onRetry={() => void refetch()} />
    );
  }
  if (cart.items.length === 0) {
    return (
      <EmptyState
        title={t("checkout.empty")}
        description={t("checkout.emptyHint")}
        action={
          <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
            {t("checkout.browse")}
          </Link>
        }
      />
    );
  }
  if (cart.items.some((i) => i.notice === "OUT_OF_STOCK")) {
    return (
      <EmptyState
        title={t("checkout.soldOut")}
        description={t("checkout.soldOutHint")}
        action={
          <Link href={routes.cart()} className={buttonClasses({ variant: "secondary" })}>
            {t("checkout.backToCart")}
          </Link>
        }
      />
    );
  }

  const summary = (
    <OrderSummary
      cart={cart}
      method={method}
      quote={hasCodes(codes) ? quote.data : undefined}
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
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <MobileSummaryBar dueCents={amountDue(totals)}>{summary}</MobileSummaryBar>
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
      <div className="hidden lg:block">{summary}</div>
    </div>
  );
}
