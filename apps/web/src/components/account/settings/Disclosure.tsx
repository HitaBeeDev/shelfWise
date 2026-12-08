"use client";

import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ A quiet text disclosure for the longer explanations ("How this works"): a small
 * underlined label with a chevron, the details under it. Opening, the panel grows to its
 * natural height (250ms, grid rows 0fr → 1fr) while its words fade in (180ms) and the
 * chevron turns (180ms); closing, the words fade first (100ms) as it folds (200ms).
 * Folded, the details are inert. With reduced motion it simply opens and closes.
 */
export function Disclosure({
  label,
  children,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="group inline-flex items-center gap-1 text-[0.8125rem] text-ink-muted underline decoration-ink/25 underline-offset-4 transition-[color,text-decoration-color] duration-(--motion-fast) hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {label}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            "size-3 transition-transform duration-180 ease-page motion-reduce:transition-none",
            open && "rotate-180",
          )}
        >
          <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] duration-250" : "grid-rows-[0fr] duration-200",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity ease-page motion-reduce:transition-none",
            open ? "opacity-100 delay-50 duration-180" : "opacity-0 duration-100",
          )}
        >
          <div className="grid max-w-prose gap-1.5 pt-2 text-[0.8125rem] leading-relaxed text-ink-muted">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
