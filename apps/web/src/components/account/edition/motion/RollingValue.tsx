"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Keyed on the value, so only real values are ever shown, never intermediate counts.
 */
export function RollingValue({
  value,
  label,
  className,
}: {
  value: string;
  /** What screen readers hear instead of the bare numeral. */
  label?: string;
  className?: string;
}) {
  const [first] = useState(value);
  const animate = value !== first;
  return (
    <span className={cn("inline-block overflow-hidden align-bottom", className)}>
      <span key={value} data-ed-roll={animate ? "" : undefined} className="inline-block">
        <span aria-hidden={label ? true : undefined}>{value}</span>
        {label && <span className="sr-only">{label}</span>}
      </span>
    </span>
  );
}
