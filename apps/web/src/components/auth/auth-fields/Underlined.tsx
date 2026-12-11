"use client";

import type { ReactNode } from "react";

/* Class strings live in auth-styles.ts so server components can read them too. */

export function Underlined({ children }: { children: ReactNode }) {
  return (
    <span className="group/field relative block">
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-ink transition-transform duration-[180ms] ease-page group-focus-within/field:scale-x-100 group-has-[[aria-invalid=true]]/field:bg-vermilion-deep motion-reduce:transition-none"
      />
    </span>
  );
}
