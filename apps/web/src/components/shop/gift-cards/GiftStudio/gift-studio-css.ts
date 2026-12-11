import { EASE } from "@/lib/motion";

export const GIFT_STUDIO_CSS = `
[data-studio] { transition: background-color 450ms ${EASE}, color 450ms ${EASE}; }
[data-st-tilt] { transition: rotate 500ms ${EASE}; }
[data-stage="1"] [data-st-tilt] { rotate: -3deg; }
[data-stage="2"] [data-st-tilt] { rotate: -1.5deg; }
@media (min-width: 1024px) {
  [data-stage] { grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: auto 1fr; }
  [data-stage="1"] .st-head { grid-area: 1 / 1 / 2 / 6; }
  [data-stage="1"] .st-ctrl { grid-area: 2 / 1 / 3 / 6; }
  [data-stage="1"] .st-card { grid-area: 1 / 7 / 3 / 13; align-self: center; justify-self: center; width: min(100%, 36rem); }
  [data-stage="2"] .st-card { grid-area: 1 / 1 / 3 / 6; align-self: start; width: min(100%, 30rem); margin-top: 0.5rem; }
  [data-stage="2"] .st-head { grid-area: 1 / 7 / 2 / 13; }
  [data-stage="2"] .st-ctrl { grid-area: 2 / 7 / 3 / 13; }
  [data-stage="3"] .st-head { grid-area: 1 / 1 / 2 / 8; align-self: end; }
  [data-stage="3"] .st-card { grid-area: 1 / 9 / 2 / 13; width: min(100%, 22rem); justify-self: end; }
  [data-stage="3"] .st-ctrl { grid-area: 2 / 1 / 3 / 13; }
}
@media (prefers-reduced-motion: no-preference) {
  [data-st-line] { animation: st-line 350ms ${EASE} backwards; animation-delay: calc(var(--k) * 50ms); }
  [data-st-rise] { animation: st-rise 250ms ${EASE} 120ms backwards; }
  [data-st-date] { animation: st-date 220ms ${EASE} backwards; }
  [data-st-settle] { animation: st-settle 600ms ${EASE} backwards; }
}
@media (prefers-reduced-motion: reduce) {
  [data-studio], [data-st-tilt] { transition: none; }
}
@keyframes st-line { from { translate: 0 105%; } }
@keyframes st-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes st-date { from { opacity: 0; translate: 0 6px; } }
@keyframes st-settle { from { opacity: 0; translate: 0 16px; rotate: -4deg; } }
`;
