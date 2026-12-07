import { EASE } from "./collection";

/**
 * ★ The collection's choreography ("For later."), beside the edition's own (EditionMotion
 * carries the masthead's masks). Motion only follows the reader's own changes:
 *
 * - Switching lists: the outgoing books fade (120ms), the incoming list rises 8px into
 *   place (260ms). The same rise carries the empty panel in when the last book leaves,
 *   and the collection in when the first one arrives.
 * - A removed book fades and shrinks to 96% (180ms); its neighbours glide into the gap
 *   (FLIP, 360ms) — both in SavedBooks, with the Web Animations API.
 * - Dialogs: opacity and 8px → 0 in (240ms), a plain fade out (150ms) — WishlistDialog.
 *
 * Everything sits behind `prefers-reduced-motion: no-preference`.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-wl-in] { animation: wl-in 260ms ${EASE} backwards; }
  [data-wl-out] { animation: wl-out 120ms ${EASE} forwards; pointer-events: none; }
}
@keyframes wl-in { from { opacity: 0; translate: 0 8px; } }
@keyframes wl-out { to { opacity: 0; } }
`;

export function WishlistMotion() {
  return (
    <style href="wishlist-collection" precedence="default">
      {CSS}
    </style>
  );
}
