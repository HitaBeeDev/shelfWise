import { EASE } from "@/lib/motion";

import { LEAVE_MS } from "./presence.constants";

export const SETTINGS_MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-st-in] { animation: st-in 250ms ${EASE} backwards; }
  [data-st-out] { animation: st-out ${LEAVE_MS}ms ${EASE} forwards; }
  [data-st-note] { animation: st-in 200ms ${EASE} backwards; }
  [data-st-new] { animation: st-new 250ms ${EASE} backwards; }
  [data-st-fade] { animation: st-fade 180ms ${EASE} backwards; }
}
@keyframes st-in { from { opacity: 0; translate: 0 8px; } }
@keyframes st-out { to { opacity: 0; } }
@keyframes st-new { from { opacity: 0; translate: 0 6px; } }
@keyframes st-fade { from { opacity: 0; } }
`;
