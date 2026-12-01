"use client";

import {
  deliveryEstimate,
  orderChangeWindow,
  type OrderStatus,
  type ShippingMethod,
} from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { Link, useLang, useT } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { useCurrentMinute } from "@/lib/use-current-minute";
import { cn } from "@/lib/utils";

const PAID: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];
const SENT: OrderStatus[] = ["SHIPPED", "DELIVERED"];

export interface TimelineStep {
  title: string;
  detail: string;
  state: "done" | "current" | "upcoming";
}

/**
 * The four steps after "Buy now": placed, paid, packed and sent, arrives. The dates are the
 * shop's delivery estimate for an order placed at `now` (all books at checkout are in
 * stock). Pure, for tests.
 */
export function timelineSteps(
  status: OrderStatus | undefined,
  /** Unknown (a guest's link opened in another tab): the steps without dates. */
  method: ShippingMethod | undefined,
  now: number,
  lang: Locale = "en",
): TimelineStep[] {
  const t = getT(lang);
  const estimate = method && deliveryEstimate(new Date(now), method);
  const paid = status !== undefined && PAID.includes(status);
  const sent = status !== undefined && SENT.includes(status);
  const day = (date: string) => formatDayRange(date, date, lang);
  return [
    { title: t("next.placed"), detail: t("next.placedDetail"), state: "done" },
    {
      title: t(paid ? "next.paid" : "next.paying"),
      detail: t(paid ? "next.paidDetail" : "next.payingDetail"),
      state: paid ? "done" : "current",
    },
    {
      title: t("next.sent"),
      detail: !estimate
        ? t("next.sentUnknown")
        : t(estimate.dispatchToday ? "next.sentToday" : "next.sentOn", {
            date: day(estimate.dispatchDate),
          }),
      state: sent ? "done" : paid ? "current" : "upcoming",
    },
    {
      title: t("next.arrives"),
      detail:
        estimate && method
          ? t("next.arrivesDetail", {
              range: formatDayRange(estimate.earliest, estimate.latest, lang),
              method: t(`method.${method}`),
            })
          : t("next.arrivesUnknown"),
      state: status === "DELIVERED" ? "done" : "upcoming",
    },
  ];
}

/**
 * ★ "What happens next" on the confirmation page (CHECKLIST §4.6): a short timeline from
 * the order to the doorstep, then what can still change. Cancelling is possible until the
 * payment is captured (`orderChangeWindow`, the order page's rule); it needs an account,
 * so a guest is pointed to support instead.
 */
export function WhatHappensNext({
  orderNumber,
  status,
  method,
  signedIn,
}: {
  orderNumber: string;
  status: OrderStatus | undefined;
  method: ShippingMethod | undefined;
  signedIn: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const minute = useCurrentMinute();
  if (minute === null) return null;
  const steps = timelineSteps(status, method, minute, lang);

  return (
    <section
      aria-labelledby="next-heading"
      className="grid gap-5 rounded-md border border-line bg-surface p-5"
    >
      <h2 id="next-heading" className="font-serif text-xl">
        {t("next.heading")}
      </h2>
      <ol className="grid">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="relative grid grid-cols-[1.75rem_1fr] gap-3 pb-5 last:pb-0"
          >
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-7 bottom-0 left-[0.8125rem] w-px",
                  step.state === "done" ? "bg-success" : "bg-line-strong",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "grid size-7 place-items-center rounded-full text-xs font-semibold",
                step.state === "done" && "bg-success text-paper",
                step.state === "current" && "bg-ink text-paper",
                step.state === "upcoming" && "border border-line-strong bg-surface text-ink-muted",
              )}
            >
              {step.state === "done" ? "✓" : i + 1}
            </span>
            <div className="grid gap-0.5 pt-1 text-sm">
              <p
                className={cn(
                  "font-medium",
                  step.state === "upcoming" ? "text-ink-muted" : "text-ink",
                )}
              >
                {step.title}
                <span className="sr-only"> ({t(`next.state.${step.state}`)})</span>
              </p>
              <p className="text-ink-muted">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <CancelWindow orderNumber={orderNumber} status={status} signedIn={signedIn} />
    </section>
  );
}

/** Whether the order can still be cancelled or changed, and how. */
function CancelWindow({
  orderNumber,
  status,
  signedIn,
}: {
  orderNumber: string;
  status: OrderStatus | undefined;
  signedIn: boolean;
}) {
  const t = useT();
  // Unknown yet (first poll): the order exists and isn't paid, as PENDING.
  const changes = orderChangeWindow(status ?? "PENDING");
  const link = "font-medium text-accent underline-offset-4 hover:underline";
  const manage = signedIn ? routes.accountOrder(orderNumber) : routes.support(orderNumber);

  return (
    <div className="grid gap-1.5 rounded-sm border border-line bg-surface-sunken p-4 text-sm">
      <h3 className="font-medium text-ink">
        {t(changes.canCancel ? "next.cancelOpen" : "next.cancelClosed")}
      </h3>
      <p className="text-pretty text-ink-muted">
        {changes.canCancel
          ? t(signedIn ? "next.cancelOpenText" : "next.cancelOpenGuest")
          : changes.canChangeAddress
            ? t(signedIn ? "next.addressText" : "next.addressGuest")
            : null}{" "}
        {t("next.withdraw", { days: WITHDRAWAL_DAYS })}
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        {(changes.canCancel || changes.canChangeAddress) && (
          <Link href={manage} className={link}>
            {t(signedIn ? "next.manage" : "next.contact")}
          </Link>
        )}
        <Link href={routes.withdrawal()} className={link}>
          {t("next.withdrawLink")}
        </Link>
      </p>
    </div>
  );
}
