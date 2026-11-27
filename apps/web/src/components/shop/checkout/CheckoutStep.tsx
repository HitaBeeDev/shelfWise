"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

interface CheckoutStepProps {
  number: number;
  title: string;
  state: "done" | "current" | "upcoming";
  /** One-line summary of a finished step ("rosa@example.de"). */
  summary?: ReactNode;
  onEdit?: () => void;
  children?: ReactNode;
}

/**
 * One checkout step. Done steps collapse to a summary with "Edit"; the current step is
 * open and receives focus on its heading, so keyboard and screen-reader users land in it.
 */
export function CheckoutStep({
  number,
  title,
  state,
  summary,
  onEdit,
  children,
}: CheckoutStepProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const t = useT();
  const wasCurrent = useRef(state === "current");

  useEffect(() => {
    // Move focus only when a step *becomes* current (not on first render).
    if (state === "current" && !wasCurrent.current) headingRef.current?.focus();
    wasCurrent.current = state === "current";
  }, [state]);

  return (
    <section
      aria-labelledby={`step-${number}`}
      aria-current={state === "current" ? "step" : undefined}
      className={cn(
        "rounded-md border p-5",
        state === "current" ? "border-line-strong bg-surface shadow-sm" : "border-line",
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id={`step-${number}`}
          ref={headingRef}
          tabIndex={-1}
          className={cn(
            "flex items-center gap-3 font-serif text-xl focus:outline-none",
            state === "upcoming" && "text-ink-muted",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full font-sans text-sm font-semibold",
              state === "done" && "bg-success text-paper",
              state === "current" && "bg-ink text-paper",
              state === "upcoming" && "border border-line-strong text-ink-muted",
            )}
          >
            {state === "done" ? "✓" : number}
          </span>
          {title}
          {state === "done" && <span className="sr-only">{t("step.done")}</span>}
        </h2>
        {state === "done" && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xs text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("step.edit")}
            <span className="sr-only"> {title}</span>
          </button>
        )}
      </div>
      {state === "done" && summary && (
        <div className="mt-2 pl-10 text-sm text-ink-muted">{summary}</div>
      )}
      {state === "current" && <div className="mt-5 grid gap-4 sm:pl-10">{children}</div>}
    </section>
  );
}
