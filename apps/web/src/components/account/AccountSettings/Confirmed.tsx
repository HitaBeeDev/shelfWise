"use client";

import { type ReactNode } from "react";

export function Confirmed({ children }: { children: ReactNode }) {
  return (
    <span data-st-note="" className="inline-flex items-center gap-1.5 text-sm text-ink">
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      {children}
    </span>
  );
}
