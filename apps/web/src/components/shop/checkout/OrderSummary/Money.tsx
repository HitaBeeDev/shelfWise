"use client";

import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { cn } from "@/lib/utils";

/**
 * Keyed on the value, so only real values are ever shown.
 */
export function Money({ cents, className }: { cents: number; className?: string }) {
  const [first] = useState(cents);
  return (
    <span className={cn("inline-block overflow-hidden align-bottom", className)}>
      <span key={cents} data-co-roll={cents === first ? undefined : ""} className="inline-block">
        {formatCents(cents)}
      </span>
    </span>
  );
}
