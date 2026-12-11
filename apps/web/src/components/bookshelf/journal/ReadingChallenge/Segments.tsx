"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 */
export function Segments({
  segments,
  filled,
  read,
  target,
  label,
}: {
  segments: number;
  filled: number;
  read: number;
  target: number;
  label: string;
}) {
  // The value before the last change (React's "information from previous renders").
  const [last, setLast] = useState(filled);
  const [from, setFrom] = useState(filled);
  if (filled !== last) {
    setFrom(last);
    setLast(filled);
  }
  const span = Math.max(1, Math.abs(filled - from));
  const step = Math.min(60, 450 / span);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={read}
      aria-valuetext={`${read} / ${target}`}
      className="flex h-3 gap-[3px] sm:gap-1"
    >
      {Array.from({ length: segments }, (_, i) => {
        const on = i < filled;
        const rising = from < filled && i >= from && i < filled;
        const falling = from > filled && i >= filled && i < from;
        const order = rising ? i - from : falling ? from - 1 - i : 0;
        return (
          <span
            key={i}
            style={{ transitionDelay: rising || falling ? `${order * step}ms` : "0ms" }}
            className={cn(
              "min-w-0 flex-1 transition-[background-color] duration-[180ms] ease-page motion-reduce:transition-none",
              on ? "bg-lime" : "bg-[#f3f0e7]/15",
            )}
          />
        );
      })}
    </div>
  );
}
