import { EASE } from "@/lib/motion";

/** Each change replaces the one before, so quick clicks never queue up. */
export const GIFT_CARD_ART_CSS = `
[data-gc-art] { transition: background-color 350ms ${EASE}, color 350ms ${EASE}; }
@media (prefers-reduced-motion: no-preference) {
  [data-gc-in] { animation: gc-in 200ms ${EASE} both; }
  [data-gc-out] { animation: gc-out 100ms linear forwards; }
  [data-gc-head-in] > span > * { animation: gc-mask 350ms ${EASE} both; }
  [data-gc-head-in] > span:nth-child(2) > * { animation-delay: 50ms; }
}
@media (prefers-reduced-motion: reduce) {
  [data-gc-art] { transition: none; }
  [data-gc-out] { display: none; }
}
@keyframes gc-in { from { opacity: 0; translate: 0 8px; } }
@keyframes gc-out { to { opacity: 0; translate: 0 -8px; } }
@keyframes gc-mask { from { translate: 0 105%; } }
`;
