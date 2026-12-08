"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Kept next to its components because globals.css holds tokens only; React dedupes the
 * <style>. Everything sits behind `prefers-reduced-motion: no-preference`.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-ed-mask] > * { animation: ed-mask 450ms ${EASE} backwards; animation-delay: calc(var(--d, 0) * 60ms); }
  [data-ed-section] { animation: ed-rise 380ms ${EASE} backwards; animation-delay: calc(180ms + var(--d, 0) * 60ms); }
  [data-ed-new] { animation: ed-arrive 420ms ${EASE} backwards; }
  [data-ed-cover][data-state="in"] { animation: ed-cover-in-next 400ms ${EASE} 60ms backwards; }
  [data-ed-dir="prev"] [data-ed-cover][data-state="in"] { animation-name: ed-cover-in-prev; }
  [data-ed-cover][data-state="out"] { animation: ed-cover-out-next 140ms ${EASE} forwards; }
  [data-ed-dir="prev"] [data-ed-cover][data-state="out"] { animation-name: ed-cover-out-prev; }
  [data-ed-info][data-state="in"] > * { animation: ed-rise-sm 220ms ${EASE} backwards; animation-delay: calc(120ms + var(--k, 0) * 30ms); }
  [data-ed-info][data-state="out"] { animation: ed-fade-out 120ms ${EASE} forwards; }
  [data-ed-roll] { animation: ed-roll 220ms ${EASE} backwards; }
  ::view-transition-group(ed-library), ::view-transition-group(ed-discovery),
  ::view-transition-group(ed-credit), ::view-transition-group(ed-journal) {
    animation-duration: 420ms; animation-timing-function: ${EASE};
  }
}
@keyframes ed-mask { from { translate: 0 105%; } }
@keyframes ed-rise { from { opacity: 0; translate: 0 12px; } }
@keyframes ed-rise-sm { from { opacity: 0; translate: 0 8px; } }
@keyframes ed-fade-out { to { opacity: 0; translate: 0 -6px; } }
@keyframes ed-roll { from { opacity: 0; translate: 0 0.5em; } }
@keyframes ed-arrive {
  from { opacity: 0; translate: 0 10px; clip-path: inset(100% 0 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes ed-cover-in-next {
  from { opacity: 0; translate: 16px 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes ed-cover-in-prev {
  from { opacity: 0; translate: -16px 0; clip-path: inset(0 0 0 100%); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes ed-cover-out-next { to { opacity: 0; translate: -16px 0; } }
@keyframes ed-cover-out-prev { to { opacity: 0; translate: 16px 0; } }
`;

export function EditionMotion() {
  return (
    <style href="reader-edition" precedence="default">
      {CSS}
    </style>
  );
}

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
