import type { ComponentProps, ReactNode } from "react";

import { T } from "@/i18n/client";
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
  label,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { label?: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className={className} {...props}>
      <span className="sr-only">{label ?? <T k="common.loading" />}</span>
      {children}
    </div>
  );
}
