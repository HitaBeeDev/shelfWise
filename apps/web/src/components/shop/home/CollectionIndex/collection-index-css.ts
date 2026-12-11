import { EASE } from "@/lib/motion";

/** Nothing plays on load. */
export const COLLECTION_INDEX_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-col-num][data-state="in"] { animation: col-num-in 250ms ${EASE} 100ms backwards; }
  [data-col-num][data-state="out"] { animation: col-num-out 250ms ${EASE} forwards; }
  [data-col-info][data-state="in"] [data-col-item] {
    animation: col-item 220ms ${EASE} backwards;
    animation-delay: calc(180ms + var(--k, 0) * 35ms);
  }
  [data-col-info][data-state="out"] { animation: col-info-out 140ms ${EASE} forwards; }
  [data-col-art][data-state="in"] [data-col-cover] {
    animation: col-in-next 350ms ${EASE} backwards;
    animation-delay: calc(160ms + var(--k, 0) * 35ms);
  }
  [data-col][data-dir="prev"] [data-col-art][data-state="in"] [data-col-cover] { animation-name: col-in-prev; }
  [data-col-art][data-state="out"] { animation: col-out-next 160ms ${EASE} forwards; }
  [data-col][data-dir="prev"] [data-col-art][data-state="out"] { animation-name: col-out-prev; }
}
@keyframes col-num-in { from { translate: 0 100%; } }
@keyframes col-num-out { to { translate: 0 -100%; } }
@keyframes col-item { from { opacity: 0; translate: 0 10px; } }
@keyframes col-info-out { to { opacity: 0; translate: 0 -8px; } }
@keyframes col-in-next {
  from { opacity: 0; translate: 14px 0; clip-path: inset(0 100% 0 0); }
  to { opacity: 1; translate: 0 0; clip-path: inset(-40px); }
}
@keyframes col-in-prev {
  from { opacity: 0; translate: -14px 0; clip-path: inset(0 0 0 100%); }
  to { opacity: 1; translate: 0 0; clip-path: inset(-40px); }
}
@keyframes col-out-next { to { opacity: 0; translate: -12px 0; clip-path: inset(0 100% 0 0); } }
@keyframes col-out-prev { to { opacity: 0; translate: 12px 0; clip-path: inset(0 0 0 100%); } }
`;
