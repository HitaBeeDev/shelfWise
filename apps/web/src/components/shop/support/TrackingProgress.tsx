"use client";

import type { TrackingEventKind } from "@shelfwise/shared";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The parcel's journey in the steps a reader thinks in; delays sit on a step. */
const STEPS = [
  "LABEL_CREATED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;

/**
 * Where a status sits on the line, and whether something went wrong there: a delay is
 * still in transit, a missed delivery still out for delivery. Exported for tests.
 */
export function progressOf(status: TrackingEventKind): { step: number; problem: boolean } {
  switch (status) {
    case "DELAYED":
      return { step: STEPS.indexOf("IN_TRANSIT"), problem: true };
    case "FAILED_ATTEMPT":
      return { step: STEPS.indexOf("OUT_FOR_DELIVERY"), problem: true };
    default:
      return { step: STEPS.indexOf(status), problem: false };
  }
}

/**
 * ★ A parcel's progress as one horizontal line (CHECKLIST §4.11): five steps, the ones
 * behind filled, the current one highlighted (amber when it's delayed or a delivery was
 * missed). The detailed event list stays below it. Below `sm` only the current step's
 * name shows, so the line fits a phone; screen readers get an ordered list either way.
 */
export function TrackingProgress({ status }: { status: TrackingEventKind }) {
  const t = useT();
  const { step, problem } = progressOf(status);
  return (
    <ol className="grid grid-cols-5" aria-label={t("trackingPage.progress")}>
      {STEPS.map((kind, i) => {
        const done = i < step || (i === step && kind === "DELIVERED");
        const current = i === step;
        return (
          <li
            key={kind}
            aria-current={current ? "step" : undefined}
            className="relative grid justify-items-center gap-2 text-center"
          >
            {/* The line to the previous step, filled once this step is reached. */}
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-2 right-1/2 h-0.5 w-full -translate-y-1/2",
                  i <= step ? "bg-accent" : "bg-line-strong",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-10 grid size-4 place-items-center rounded-full border-2",
                done && "border-accent bg-accent",
                current &&
                  !done &&
                  (problem
                    ? "border-warning bg-warning"
                    : "border-accent bg-surface ring-4 ring-accent-soft"),
                !done && !current && "border-line-strong bg-surface",
              )}
            />
            <span
              className={cn(
                "px-0.5 text-xs leading-snug",
                current ? "font-medium text-ink" : "text-ink-muted",
              )}
            >
              {/* Visually hidden (not removed) on phones, so screen readers keep it. */}
              <span className={current ? undefined : "sr-only sm:not-sr-only"}>
                {t(`tracking.${current ? status : kind}`)}
              </span>
              <span className="sr-only">
                {" "}
                (
                {t(
                  done ? "next.state.done" : current ? "next.state.current" : "next.state.upcoming",
                )}
                )
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
