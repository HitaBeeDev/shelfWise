import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Field styling is repeated in Input, Textarea and Select on purpose, so every style lives
 * in its own component file. Set `aria-invalid` to show the error state.
 */
export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "h-10 w-full rounded-sm border border-line-strong bg-surface px-3 text-sm text-ink pointer-coarse:text-base",
        "placeholder:text-ink-muted/80",
        "transition-[border-color,box-shadow] duration-150",
        "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none",
        "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/25",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className,
      )}
      {...props}
    />
  );
}
