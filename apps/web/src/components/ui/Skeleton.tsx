import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Placeholder block. Size it with classes (`h-4 w-32`, `aspect-[2/3]`). */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-sm bg-surface-sunken motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

/** Wrap a group of skeletons so screen readers hear one "Loading…" instead of nothing. */
export function SkeletonGroup({
  label = "Loading…",
  className,
  children,
  ...props
}: ComponentProps<"div"> & { label?: string }) {
  return (
    <div role="status" aria-live="polite" className={className} {...props}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
