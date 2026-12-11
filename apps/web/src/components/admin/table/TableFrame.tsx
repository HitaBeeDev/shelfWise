import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Scrolls sideways on narrow screens; dims while the next page loads over the last one. */
export function TableFrame({
  dimmed,
  className,
  children,
}: {
  dimmed: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        className,
        "overflow-x-auto rounded-md border border-line bg-surface transition-opacity",
        dimmed && "opacity-60",
      )}
      aria-busy={dimmed}
    >
      {children}
    </div>
  );
}
