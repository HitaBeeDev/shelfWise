import { EASE } from "./collection";

/**
 * ★ The collection's choreography ("For later."), beside the edition's own (EditionMotion
 * carries the masthead's masks). Motion only follows the reader's own changes:
 *
 * - Switching lists: the outgoing books fade (120ms), the incoming list rises 8px into
 *   place (260ms). The same rise carries the empty panel in when the last book leaves,
 *   and the collection in when the first one arrives.
 * - A removed book fades and shrinks to 97% (170ms); its neighbours glide into the gap,
 *   and a change of composition (featured, gallery, grid) glides every book to its new
 *   place (FLIP, 400ms); an arriving book rises 8px (280ms). In SavedBooks (Web
 *   Animations API).
 * - "Add all to cart": each new label rises 4px into place (200ms).
 * - Dialogs: opacity and 8px → 0 in (240ms), a plain fade out (150ms) — WishlistDialog.
 *
 * Everything sits behind `prefers-reduced-motion: no-preference`.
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
