import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StagedLabelProps {
  index: number;
  stage: number;
  spread: boolean;
  animated: boolean;
  children: ReactNode;
}

/** One of the stacked labels: the current one in place, the others above or below. */
export function StagedLabel({ index, stage, spread, animated, children }: StagedLabelProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "col-start-1 row-start-1 inline-flex items-center gap-1.5",
        spread && index !== 1 ? "w-full justify-between text-left" : "justify-center",
        animated && "transition-[opacity,translate] duration-(--motion-standard) ease-page",
        index === stage
          ? "translate-y-0 opacity-100"
          : index < stage
            ? "invisible -translate-y-2 opacity-0"
            : "invisible translate-y-2 opacity-0",
      )}
    >
      {children}
    </span>
  );
}
