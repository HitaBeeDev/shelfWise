"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** Stays mounted at zero, so the roll knows the count it rolls from. */
export function CountBadge({ count }: { count: number }) {
  // Rolls only when the count changes, not on page load.
  const [shown, setShown] = useState(count);
  const [previous, setPrevious] = useState<number | null>(null);
  if (count !== shown) {
    setPrevious(shown);
    setShown(count);
  }
  if (count === 0) return null;

  return (
    <span
      aria-hidden
      className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 overflow-hidden bg-lime px-1 text-[0.6875rem] leading-none font-bold text-ink tabular-nums"
    >
      {previous !== null && previous > 0 && (
        <span
          key={`out-${previous}-${count}`}
          className={cn(
            "col-start-1 row-start-1 grid place-items-center",
            "-translate-y-full opacity-0 transition-[translate,opacity] duration-(--motion-fast) ease-page starting:translate-y-0 starting:opacity-100",
          )}
        >
          {previous > 99 ? "99+" : previous}
        </span>
      )}
      <span
        key={count}
        className={cn(
          "col-start-1 row-start-1 grid place-items-center",
          previous !== null &&
            "transition-[translate,opacity] duration-(--motion-fast) ease-page starting:translate-y-full starting:opacity-0",
        )}
      >
        {count > 99 ? "99+" : count}
      </span>
    </span>
  );
}
