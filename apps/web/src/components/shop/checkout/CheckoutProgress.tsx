"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/**
 * Steps not reached yet can't be chosen, so nothing skips validation.
 */
export function CheckoutProgress({
  current,
  titles,
  onSelect,
}: {
  current: number;
  titles: string[];
  onSelect?: (index: number) => void;
}) {
  const t = useT();
  const index = Math.min(Math.max(current, 0), titles.length - 1);

  return (
    <nav aria-label={t("progress.label")}>
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {titles.map((title, i) => {
          const state = i < index ? "done" : i === index ? "current" : "upcoming";
          const label = (
            <>
              <span
                aria-hidden
                className="relative mb-2 block h-0.5 w-full overflow-hidden bg-line"
              >
                <span
                  className={cn(
                    "absolute inset-0 origin-left transition-[scale,background-color] duration-[280ms] ease-page motion-reduce:transition-none",
                    state === "upcoming" ? "scale-x-0" : "scale-x-100",
                    state === "current" ? "bg-vermilion" : "bg-ink",
                  )}
                />
              </span>
              <span className="flex items-baseline gap-1.5">
                <span
                  aria-hidden
                  className="hidden font-mono text-[0.6875rem] text-ink-muted sm:inline"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                {state === "done" && (
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="size-3 shrink-0 self-center max-[26rem]:hidden"
                  >
                    <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
                  </svg>
                )}
                <span className="truncate">{title}</span>
              </span>
              {state === "done" && <span className="sr-only"> {t("step.done")}</span>}
            </>
          );
          const text = cn(
            "block w-full text-left text-xs transition-colors duration-[280ms] sm:text-sm",
            state === "current" && "font-medium text-ink",
            state === "done" && "text-ink",
            state === "upcoming" && "text-ink-muted",
          );
          return (
            <li key={title} aria-current={state === "current" ? "step" : undefined}>
              {state === "done" && onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  className={cn(
                    text,
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink hover:[&>span:last-of-type]:underline",
                  )}
                >
                  {label}
                </button>
              ) : (
                <span className={text}>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
