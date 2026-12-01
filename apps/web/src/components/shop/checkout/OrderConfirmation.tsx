"use client";

import type { CancelReason, OrderStatus } from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { VatLine } from "@/components/shop/VatLine";
import { buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useLang, useT } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { type OrderSnapshot, useOrderSnapshot } from "@/lib/checkout-handoff";
import { cartKeys, orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { CreateAccountOffer } from "./CreateAccountOffer";
import { WhatHappensNext } from "./WhatHappensNext";

const POLL_MS = 1500;
/** After this, stop polling and say so: the webhook can be late, the email will follow. */
const GIVE_UP_AFTER_MS = 2 * 60_000;

const IN_PROGRESS: OrderStatus[] = ["PENDING", "AUTHORIZED"];
const PAID: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

/**
 * How long until the next status check: keep asking while the order is unknown, PENDING
 * (the webhook hasn't arrived, which can be after the redirect) or AUTHORIZED (waiting for
 * the capture); stop once it's final or after giving up. Exported for tests.
 */
export function nextPollMs(status: OrderStatus | undefined, gaveUp: boolean): number | false {
  if (gaveUp) return false;
  if (status === undefined || IN_PROGRESS.includes(status)) return POLL_MS;
  return false;
}

export type ConfirmationView =
  | { kind: "processing"; title: string; text: string }
  | { kind: "paid"; title: string; text: string }
  | { kind: "problem"; title: string; text: string; action: { href: string; label: string } };

/**
 * What the confirmation page says, from the order's status **on the server** (CHECKLIST
 * 14.2): Stripe's `redirect_status` can only make it admit a failure early, never claim
 * a payment. Exported for tests.
 */
export function confirmationView(
  status: OrderStatus | undefined,
  cancelReason: CancelReason | null | undefined,
  email: string | undefined,
  stripeSaysFailed: boolean,
  /** For "pay again" (CHECKLIST 25.8): the order stays PENDING after a failed payment. */
  orderNumber?: string,
  lang: Locale = "en",
): ConfirmationView {
  const t = getT(lang);
  if (stripeSaysFailed && (status === undefined || status === "PENDING")) {
    return {
      kind: "problem",
      title: t("confirm.failed.title"),
      text: t("confirm.failed.text"),
      // The same order, its own PaymentIntent: never a second order for the same cart.
      action: orderNumber
        ? { href: routes.checkoutPay(orderNumber), label: t("confirm.retry") }
        : { href: routes.checkout(), label: t("confirm.tryAgain") },
    };
  }
  if (status === undefined || status === "PENDING") {
    return {
      kind: "processing",
      title: t("confirm.processing.title"),
      text: t("confirm.processing.text"),
    };
  }
  if (status === "AUTHORIZED") {
    return {
      kind: "processing",
      title: t("confirm.authorized.title"),
      text: t("confirm.authorized.text"),
    };
  }
  if (PAID.includes(status)) {
    return {
      kind: "paid",
      title: t("confirm.paid.title"),
      text: email ? t("confirm.paid.sentTo", { email }) : t("confirm.paid.sent"),
    };
  }
  if (status === "CANCELLED" && cancelReason === "OUT_OF_STOCK") {
    return {
      kind: "problem",
      title: t("confirm.soldOut.title"),
      text: t("confirm.soldOut.text"),
      action: { href: routes.cart(), label: t("confirm.backToCart") },
    };
  }
  if (status === "CANCELLED" && cancelReason === "PAYMENT_FAILED") {
    return {
      kind: "problem",
      title: t("confirm.failed.title"),
      text: t("confirm.paymentFailed.text"),
      action: { href: routes.checkout(), label: t("confirm.tryAgain") },
    };
  }
  if (status === "EXPIRED") {
    return {
      kind: "problem",
      title: t("confirm.expired.title"),
      text: t("confirm.expired.text"),
      action: { href: routes.cart(), label: t("confirm.backToCart") },
    };
  }
  return {
    kind: "problem",
    title: t("confirm.cancelled.title"),
    text: t("confirm.cancelled.text"),
    action: { href: routes.books(), label: t("confirm.keepBrowsing") },
  };
}

interface OrderConfirmationProps {
  orderNumber: string;
  /** Stripe's `redirect_status` on the return URL: succeeded, processing or failed. */
  redirectStatus: string | undefined;
}

/**
 * ★ The page after payment. The webhook, not this redirect, decides whether an order is
 * paid (it may arrive after the browser does), so the status is polled until it's final.
 */
export function OrderConfirmation({ orderNumber, redirectStatus }: OrderConfirmationProps) {
  const queryClient = useQueryClient();
  const { status: authStatus } = useUser();
  const t = useT();
  const lang = useLang();
  // Stop polling after a while and say so (a timer, not Date.now() in render).
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  // From checkout, this tab only (hydration-safe; see useOrderSnapshot).
  const snapshot = useOrderSnapshot(orderNumber);

  const statusQuery = useQuery({
    queryKey: [...orderKeys.detail(orderNumber), "status"],
    queryFn: ({ signal }) => endpoint("orders.status", { params: { number: orderNumber }, signal }),
    refetchInterval: (query) => nextPollMs(query.state.data?.status, gaveUp),
  });

  // The owner of the order can read it in full, e.g. when the link opens in a new tab.
  const fullOrder = useQuery({
    queryKey: orderKeys.detail(orderNumber),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: orderNumber }, signal }),
    enabled: authStatus === "authenticated" && snapshot === null,
    retry: false,
  });

  const status = statusQuery.data?.status;
  const tookTooLong = gaveUp && (status === undefined || IN_PROGRESS.includes(status));

  // Once paid, the bought books have left the cart on the server: refresh the badge.
  useEffect(() => {
    if (status && (status === "AUTHORIZED" || PAID.includes(status))) {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    }
  }, [status, queryClient]);

  const order: OrderSnapshot | null =
    snapshot ??
    (fullOrder.data
      ? {
          email: fullOrder.data.email,
          items: fullOrder.data.items.map((i) => ({
            title: i.title,
            format: i.format,
            quantity: i.quantity,
            lineTotalCents: i.lineTotalCents,
            gift: i.gift,
          })),
          totals: fullOrder.data.totals,
          shippingMethod: fullOrder.data.shippingMethod,
        }
      : null);

  const view = confirmationView(
    status,
    statusQuery.data?.cancelReason,
    order?.email,
    redirectStatus === "failed",
    orderNumber,
    lang,
  );

  return (
    <div className="grid gap-8">
      <header className="grid gap-2">
        <p
          className={cn(
            "text-xs font-semibold tracking-[0.2em] uppercase",
            view.kind === "problem" ? "text-danger" : "text-success",
          )}
        >
          {t(view.kind === "problem" ? "confirm.notCompleted" : "confirm.thankYou")}
        </p>
        <h1 className="font-serif text-4xl tracking-tight">
          {t(view.kind === "problem" ? "confirm.wrong" : "confirm.in")}
        </h1>
        <p className="text-ink-muted">
          {t("confirm.number")} <span className="font-mono text-ink select-all">{orderNumber}</span>
        </p>
      </header>

      {/* Announced as it changes: processing → paid (or a problem). */}
      <section
        aria-live="polite"
        className={cn(
          "grid gap-2 rounded-md border p-5",
          view.kind === "paid" && "border-success/40 bg-success-soft",
          view.kind === "processing" && "border-line-strong bg-surface",
          view.kind === "problem" && "border-danger/40 bg-danger-soft",
        )}
      >
        {statusQuery.isError ? (
          <p className="text-sm text-ink">{t("confirm.statusError")}</p>
        ) : (
          <>
            <h2 className="flex items-center gap-3 font-serif text-xl">
              {view.kind === "processing" && (
                <span
                  aria-hidden
                  className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-muted motion-reduce:animate-none"
                />
              )}
              {view.kind === "paid" && (
                <span aria-hidden className="text-success">
                  ✓
                </span>
              )}
              {view.title}
            </h2>
            <p className="text-sm text-ink">{tookTooLong ? t("confirm.tooLong") : view.text}</p>
            {/* Still unpaid after a while (closed the payment page, a lost redirect): pay again. */}
            {tookTooLong && status === "PENDING" && (
              <Link
                href={routes.checkoutPay(orderNumber)}
                className={buttonClasses({
                  variant: "secondary",
                  className: "mt-2 justify-self-start",
                })}
              >
                {t("confirm.retry")}
              </Link>
            )}
            {view.kind === "problem" && (
              <Link
                href={view.action.href}
                className={buttonClasses({
                  variant: "secondary",
                  className: "mt-2 justify-self-start",
                })}
              >
                {view.action.label}
              </Link>
            )}
          </>
        )}
      </section>

      {view.kind !== "problem" && !statusQuery.isError && (
        <WhatHappensNext
          orderNumber={orderNumber}
          status={status}
          method={order?.shippingMethod}
          signedIn={authStatus === "authenticated"}
        />
      )}

      {order ? (
        <section
          aria-labelledby="order-items"
          className="grid gap-4 rounded-md border border-line bg-surface p-5"
        >
          <h2 id="order-items" className="font-serif text-xl">
            {t("confirm.books")}
          </h2>
          <ul className="grid gap-3 text-sm">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  <span className="text-ink">
                    {item.quantity} × {item.title}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {t(`format.${item.format}.label`)}
                  </span>
                  <GiftNote gift={item.gift ?? null} className="mt-1" />
                </span>
                <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="grid gap-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">{t("common.shipping")}</dt>
              <dd className="tabular-nums">
                {order.totals.shippingCents === 0
                  ? t("common.free")
                  : formatCents(order.totals.shippingCents)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="font-medium">{t("common.total")}</dt>
              <dd className="font-serif text-2xl font-semibold tabular-nums">
                {formatCents(order.totals.totalCents)}
              </dd>
            </div>
            <VatLine vatCents={order.totals.vatCents} />
          </dl>
        </section>
      ) : fullOrder.isFetching ? (
        <Skeleton className="h-40 w-full" />
      ) : null}

      {view.kind !== "problem" && <CreateAccountOffer orderNumber={orderNumber} />}
    </div>
  );
}
