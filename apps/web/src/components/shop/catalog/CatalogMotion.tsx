"use client";

import { useEffect } from "react";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** After this the opening has played; <html data-catalog-entered> keeps it from replaying. */
const ENTERED_AFTER_MS = 800;

/**
 * Once per visit; coming back from a book shows the page at rest. Arriving tiles are keyed
 * by book, so the books that stay don't move or blink. Nothing is hidden without the CSS.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  :root:not([data-catalog-entered]) [data-catalog="fade"] { animation: cat-settle 220ms ${EASE} backwards; }
  :root:not([data-catalog-entered]) [data-catalog="line"] { animation: cat-line 450ms ${EASE} backwards; }
  :root:not([data-catalog-entered]) em[data-catalog="line"] { animation-duration: 500ms; animation-delay: 60ms; }
  :root:not([data-catalog-entered]) [data-catalog="tool"] { animation: cat-fade 180ms ${EASE} 120ms backwards; }
  :root:not([data-catalog-entered]) [data-catalog="side"] { animation: cat-side 250ms ${EASE} 100ms backwards; }
  :root:not([data-catalog-entered]) li:nth-child(-n + 5) > [data-card] [data-tile-art] {
    animation: cat-art 350ms ${EASE} backwards;
    animation-delay: calc(150ms + var(--n, 0) * 25ms);
  }
  :root[data-catalog-entered] [data-card] {
    transition: opacity 240ms ${EASE}, translate 240ms ${EASE};
    transition-delay: calc(min(var(--n, 0), 4) * 25ms);
  }
  @starting-style {
    :root[data-catalog-entered] [data-card] { opacity: 0; translate: 0 6px; }
  }
}
@keyframes cat-settle { from { opacity: 0; translate: 0 6px; } }
@keyframes cat-line { from { translate: 0 100%; } }
@keyframes cat-fade { from { opacity: 0; } }
@keyframes cat-side { from { opacity: 0; translate: -6px 0; } }
@keyframes cat-art { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
`;

export function CatalogMotion() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.catalogEntered !== undefined) return;
    const timer = window.setTimeout(() => {
      root.dataset.catalogEntered = "";
    }, ENTERED_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <style href="catalog-motion" precedence="default">
      {CSS}
    </style>
  );
}
