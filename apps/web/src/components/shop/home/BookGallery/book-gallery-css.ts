import { EASE } from "@/lib/motion";

/**
 * The entrance is a keyframe so it replays on every opening and cancels cleanly when
 * interrupted. `useFit` writes data-fit 0–5; each step keeps the ones before.
 */
export const BOOK_GALLERY_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-panel][data-open] [data-item] {
    animation: gallery-item var(--motion-reveal) ${EASE} backwards;
    animation-delay: calc(var(--motion-reveal-delay) + var(--k, 0) * var(--motion-stagger-tight));
  }
}
@keyframes gallery-item { from { opacity: 0; translate: 0 8px; } }
[data-fit]:not([data-fit="0"]) [data-fit-note] { -webkit-line-clamp: 2; line-clamp: 2; }
[data-fit]:not([data-fit="0"], [data-fit="1"]) [data-fit-note] { display: none; }
[data-fit]:not([data-fit="0"], [data-fit="1"], [data-fit="2"]) [data-fit-format] { display: none; }
:is([data-fit="4"], [data-fit="5"]) [data-fit-title] { -webkit-line-clamp: 2; line-clamp: 2; }
[data-fit="5"] [data-fit-author] { -webkit-line-clamp: 1; line-clamp: 1; }
`;
