"use client";

import type { Order } from "@shelfwise/shared";

import { useFormat, useT } from "@/i18n/client";
import { ORDER_FLOW, TERMINAL } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/**
 * Where the order is: the usual path (placed → paid → shipped → delivered) with the time
 * each step happened, or, for a cancelled / expired / refunded order, the steps it did
 * reach followed by how it ended.
 */
export function OrderTimeline({ order }: { order: Order }) {
  const reachedAt = new Map(order.history.map((h) => [h.status, h.at]));
  const ended = TERMINAL.includes(order.status);
  const steps = ended ? ORDER_FLOW.filter((s) => reachedAt.has(s.status)) : ORDER_FLOW;
  const currentIndex = ORDER_FLOW.findIndex((s) => s.status === order.status);
  const t = useT();
  const format = useFormat();

  return (
    <ol className="grid gap-0" aria-label={t("timeline.label")}>
      {steps.map((step, i) => {
        const at = reachedAt.get(step.status);
        const done = at !== undefined;
        const current = !ended && i === currentIndex;
        const last = i === steps.length - 1 && !ended;
        return (
          <li key={step.status} className="relative grid grid-cols-[1.5rem_1fr] gap-3 pb-5">
            {!last && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-6 bottom-0 left-[0.6875rem] w-0.5",
                  done && (ended || i < currentIndex) ? "bg-success" : "bg-line",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative grid size-6 place-items-center rounded-full text-xs",
                done ? "bg-success text-paper" : "border border-line-strong bg-surface",
                current && "ring-4 ring-success/20",
              )}
            >
              {done ? "✓" : ""}
            </span>
            <div className="grid gap-0.5">
              <p className={cn("text-sm", done ? "font-medium text-ink" : "text-ink-muted")}>
                {step.status === "PENDING"
                  ? t("orderFlow.PENDING")
                  : t(`orderStatus.${step.status}`)}
                {current && <span className="sr-only">{t("timeline.current")}</span>}
                {!done && <span className="sr-only">{t("timeline.notYet")}</span>}
              </p>
              {at && <p className="text-xs text-ink-muted">{format.dateTime(at)}</p>}
              {step.status === "SHIPPED" && order.trackingNumber && (
                <p className="text-xs text-ink-muted">
                  {t("timeline.tracking")}{" "}
                  <span className="font-mono text-ink select-all">{order.trackingNumber}</span>
                </p>
              )}
            </div>
          </li>
        );
      })}
      {ended && (
        <li className="grid grid-cols-[1.5rem_1fr] gap-3">
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-full bg-danger text-xs text-paper"
          >
            ×
          </span>
          <div className="grid gap-0.5">
            <p className="text-sm font-medium text-ink">{t(`orderStatus.${order.status}`)}</p>
            {reachedAt.get(order.status) && (
              <p className="text-xs text-ink-muted">
                {format.dateTime(reachedAt.get(order.status) ?? "")}
              </p>
            )}
            <p className="text-sm text-ink-muted">
              {order.status === "CANCELLED" && order.cancelReason
                ? t(`cancelReason.${order.cancelReason}`)
                : order.status === "REFUNDED"
                  ? t("timeline.refunded")
                  : t("timeline.expired")}
            </p>
          </div>
        </li>
      )}
    </ol>
  );
}
