"use client";

import { type OrderStatus, type ShippingMethod } from "@shelfwise/shared";

import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { useCurrentMinute } from "@/lib/use-current-minute/use-current-minute";
import { cn } from "@/lib/utils";

import { CancelWindow } from "./CancelWindow";
import { timelineSteps } from "./timeline-steps";

/**
 * Cancelling needs an account, so a guest is pointed to support instead.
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
