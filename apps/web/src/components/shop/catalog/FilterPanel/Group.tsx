"use client";

import { type ReactNode } from "react";

/**
 * Open by default when it's a common choice or already in use, so a set filter is never
 * hidden.
 */
export function Group({
  title,
  open,
  children,
}: {
  title: ReactNode;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <details data-filter-group="" open={open} className="group/fg border-t border-ink/20">
      <summary className="flex h-10 cursor-pointer list-none items-center justify-between text-[0.6875rem] font-black tracking-[0.12em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="relative size-2.5">
          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
          <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-[scale] duration-(--motion-standard) ease-page group-open/fg:scale-y-0" />
        </span>
      </summary>
      <div data-filter-body="" className="pb-4">
        {children}
      </div>
    </details>
  );
}
