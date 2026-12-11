import { EASE } from "@/lib/motion";

/**
 * Nothing plays on load: the scroll entrance in HomeMotion does that.
 */
export const BOOK_CLUB_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-club-cover][data-state="in"] { animation: club-in-next 400ms ${EASE} 100ms backwards; }
  [data-club][data-dir="prev"] [data-club-cover][data-state="in"] { animation-name: club-in-prev; }
  [data-club-cover][data-state="out"] { animation: club-out-next 180ms ${EASE} forwards; }
  [data-club][data-dir="prev"] [data-club-cover][data-state="out"] { animation-name: club-out-prev; }
  [data-club-info][data-state="in"] [data-club-item] {
    animation: club-item 200ms ${EASE} backwards;
    animation-delay: calc(160ms + var(--k, 0) * 30ms);
  }
  [data-club-info][data-state="out"] { animation: club-info-out 120ms ${EASE} forwards; }
}
@keyframes club-in-next {
  from { opacity: 0; translate: 18px 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes club-in-prev {
  from { opacity: 0; translate: -18px 0; clip-path: inset(0 0 0 100%); }
  to { opacity: 1; translate: 0 0; clip-path: inset(0 0 0 0); }
}
@keyframes club-out-next { to { opacity: 0; translate: -16px 0; clip-path: inset(0 100% 0 0); } }
@keyframes club-out-prev { to { opacity: 0; translate: 16px 0; clip-path: inset(0 0 0 100%); } }
@keyframes club-item { from { opacity: 0; translate: 0 8px; } }
@keyframes club-info-out { to { opacity: 0; translate: 0 -6px; } }
`;
