"use client";

import type { OrderStatus } from "@shelfwise/shared";

import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { ConfirmationView } from "./confirmation-view";

interface ConfirmationStatusProps {
  view: ConfirmationView;
  status: OrderStatus | undefined;
  statusFailed: boolean;
  tookTooLong: boolean;
  orderNumber: string;
}

/** Announced as it changes: processing → paid (or a problem). */
export function ConfirmationStatus({
  view,
  status,
  statusFailed,
  tookTooLong,
  orderNumber,
}: ConfirmationStatusProps) {
  const t = useT();
  const action = buttonClasses({ variant: "secondary", className: "mt-2 justify-self-start" });
  return (
    <section
      aria-live="polite"
      className={cn(
        "grid gap-2 rounded-md border p-5",
        view.kind === "paid" && "border-success/40 bg-success-soft",
        view.kind === "processing" && "border-line-strong bg-surface",
        view.kind === "problem" && "border-danger/40 bg-danger-soft",
      )}
    >
      {statusFailed ? (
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
            <Link href={routes.checkoutPay(orderNumber)} className={action}>
              {t("confirm.retry")}
            </Link>
          )}
          {view.kind === "problem" && (
            <Link href={view.action.href} className={action}>
              {view.action.label}
            </Link>
          )}
        </>
      )}
    </section>
  );
}
