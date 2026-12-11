import type { ComponentProps, ReactNode } from "react";

import { T } from "@/i18n/client/T";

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
