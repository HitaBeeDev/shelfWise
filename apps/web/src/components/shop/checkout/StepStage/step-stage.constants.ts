import { EASE } from "@/lib/motion";

export const OUT_MS = 120;

export const IN_MS = 280;

export const STEP_STAGE_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-co-in="next"] { animation: co-in-next ${IN_MS}ms ${EASE} backwards; }
  [data-co-in="back"] { animation: co-in-back ${IN_MS}ms ${EASE} backwards; }
}
@keyframes co-in-next { from { opacity: 0; translate: 12px 0; } }
@keyframes co-in-back { from { opacity: 0; translate: -12px 0; } }
`;
