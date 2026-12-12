import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Native, for correct keyboard, mobile pickers and screen-reader support. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-sm border border-line-strong bg-surface pr-9 pl-3 text-sm text-ink pointer-coarse:text-base",
          "transition-[border-color,box-shadow] duration-150",
          "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none",
          "disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger",
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
      >
        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
