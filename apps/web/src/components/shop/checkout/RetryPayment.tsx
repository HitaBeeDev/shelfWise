"use client";

import { amountDue } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { formatCents } from "@/components/shop/PriceTag";
import { buttonClasses } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

import { PaymentNotice } from "./PaymentNotice";
import { PaymentStep } from "./PaymentStep";

/**
 * ★ "Retry payment" / "Pay another way" for a PENDING order (CHECKLIST 25.8), from the
 * confirmation page and the order page. The API hands back the order's own PaymentIntent
 * (never a second one, so it can't be paid twice); a paid or ended order answers 409 and
 * this page says so.
 */
export function RetryPayment({ orderNumber }: { orderNumber: string }) {
  const payment = useQuery({
    queryKey: [...orderKeys.detail(orderNumber), "payment"],
    queryFn: () => endpoint("orders.pay", { params: { number: orderNumber } }),
    retry: false,
    // The client secret stays the same; no need to ask again while the page is open.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const t = useT();
  const localize = useLocalizeMessage();

  if (payment.isPending) return <Skeleton className="h-96 w-full" />;
  if (payment.isError) {
    const conflict = payment.error instanceof ApiError && payment.error.statusCode === 409;
    if (conflict) {
      return (
        <div className="grid gap-4 rounded-md border border-line bg-surface p-6">
          <h2 className="font-serif text-2xl">{t("retry.nothing")}</h2>
          <p className="text-ink-muted">{localize(payment.error.message)}</p>
          <Link
            href={`${routes.checkoutConfirmation()}?order=${encodeURIComponent(orderNumber)}`}
            className={buttonClasses({ variant: "secondary", className: "justify-self-start" })}
          >
            {t("retry.see")}
          </Link>
        </div>
      );
    }
    return (
      <ErrorState
        error={payment.error}
        title={t("retry.error")}
        onRetry={() => void payment.refetch()}
      />
    );
  }

  const order = payment.data;
  const due = amountDue(order.totals);
  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">
          {t("retry.order")} <span className="font-mono text-ink">{order.orderNumber}</span>
        </p>
        <p className="font-serif text-3xl font-semibold tabular-nums">{formatCents(due)}</p>
        {order.totals.giftCardCents > 0 && (
          <p className="text-sm text-ink-muted">
            {t("retry.giftCards", {
              paid: formatCents(order.totals.giftCardCents),
              total: formatCents(order.totals.totalCents),
            })}
          </p>
        )}
      </section>
      <PaymentNotice provider={order.paymentProvider} />
      <PaymentStep
        provider={order.paymentProvider}
        clientSecret={order.clientSecret}
        amountCents={due}
        currency="EUR"
        returnUrl={`${routes.checkoutConfirmation()}?order=${encodeURIComponent(order.orderNumber)}`}
        billingDetails={{
          email: order.email,
          name: order.billingAddress.fullName,
          address: order.billingAddress,
        }}
      />
    </div>
  );
}
