import { EASE } from "@/lib/motion";

/**
 * Only navigations through the shop's links play it (they carry the "page" type, see
 * i18n/client `Link`); streamed sections, refreshes and the back button don't.
 */
const CSS = `
::view-transition-old(.page) { animation: 140ms cubic-bezier(0.4, 0, 1, 1) both page-out; }
::view-transition-new(.page) { animation: 360ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both page-in; }
/* A book's cover carried from the home gallery onto its own page (CoverZoom). */
::view-transition-group(.morph) { animation-duration: 500ms; animation-timing-function: ${EASE}; }
@keyframes page-out { to { opacity: 0; } }
@keyframes page-in { from { opacity: 0; translate: 0 10px; } }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
`;

export function PageTransitionMotion() {
  return (
    <style href="shop-page-transition" precedence="default">
      {CSS}
    </style>
  );
}
