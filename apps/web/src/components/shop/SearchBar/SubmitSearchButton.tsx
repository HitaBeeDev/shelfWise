"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

interface SubmitSearchButtonProps {
  submitting: boolean;
  label: string | undefined;
  wrapperClassName: string;
  className: string;
}

export function SubmitSearchButton(props: SubmitSearchButtonProps) {
  const { submitting, label, wrapperClassName, className } = props;
  const t = useT();
  return (
    <div className={cn("flex shrink-0 items-center justify-between gap-3", wrapperClassName)}>
      <button
        type="submit"
        aria-disabled={submitting}
        className={cn(
          "relative shrink-0 rounded-sm font-medium",
          "transition-[background-color,color,scale] duration-(--motion-hover) active:scale-[0.94]",
          "bg-accent text-accent-ink hover:bg-accent-hover",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          submitting && "cursor-progress",
          className,
        )}
      >
        {/* The label keeps its width while the spinner shows, so nothing jumps. */}
        <span className={cn("inline-flex items-center", submitting && "invisible")}>
          {/* Every variant shows the arrow; the words are for screen readers. */}
          <span className="sr-only">{label ?? t("search.submit")}</span>
          <svg aria-hidden viewBox="0 0 16 16" className="size-[1.125rem]">
            <path
              d="M3 8h10M9 4l4 4-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        {submitting && (
          <span className="absolute inset-0 grid place-items-center">
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              className="size-4 animate-spin motion-reduce:animate-none"
            >
              <circle
                cx="10"
                cy="10"
                r="7"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="2.2"
              />
              <path
                d="M10 3a7 7 0 0 1 7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span className="sr-only">{t("search.searching")}</span>
          </span>
        )}
      </button>
    </div>
  );
}
