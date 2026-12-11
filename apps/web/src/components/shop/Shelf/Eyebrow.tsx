import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-sm font-medium text-ink-muted", className)}>
      <span aria-hidden className="h-0.5 w-8 bg-vermilion" />
      {children}
    </p>
  );
}
