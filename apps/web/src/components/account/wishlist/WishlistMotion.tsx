import { EASE } from "../../../lib/motion";

/**
 * Motion only follows the reader's own changes. The FLIP glides live in SavedBooks (Web
 * Animations API). Everything sits behind `prefers-reduced-motion: no-preference`.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-wl-in] { animation: wl-in 260ms ${EASE} backwards; }
  [data-wl-out] { animation: wl-out 120ms ${EASE} forwards; pointer-events: none; }
  [data-wl-label] { animation: wl-label 200ms ${EASE} backwards; }
}
@keyframes wl-in { from { opacity: 0; translate: 0 8px; } }
@keyframes wl-out { to { opacity: 0; } }
@keyframes wl-label { from { opacity: 0; translate: 0 4px; } }
`;

export function WishlistMotion() {
  return (
    <style href="wishlist-collection" precedence="default">
      {CSS}
    </style>
  );
}
