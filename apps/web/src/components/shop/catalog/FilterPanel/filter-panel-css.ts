import { EASE } from "@/lib/motion";

/**
 * Uses ::details-content with interpolate-size; browsers without it simply open and close.
 */
export const FILTER_PANEL_CSS = `
[data-filter-group] { interpolate-size: allow-keywords; }
@media (prefers-reduced-motion: no-preference) {
  [data-filter-group]::details-content {
    block-size: 0; overflow: clip;
    transition: block-size 180ms ${EASE}, content-visibility 180ms allow-discrete;
  }
  [data-filter-group][open]::details-content { block-size: auto; transition-duration: 240ms; }
  [data-filter-group] > [data-filter-body] { transition: opacity 240ms ${EASE}, translate 240ms ${EASE}; }
  [data-filter-group]:not([open]) > [data-filter-body] { opacity: 0; translate: 0 -4px; transition-duration: 100ms; }
}
`;
