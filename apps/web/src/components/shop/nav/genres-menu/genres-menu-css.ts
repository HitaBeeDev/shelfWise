import { EASE } from "@/lib/motion";

export const GENRES_MENU_CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-gm-area] { transition: opacity 260ms ${EASE}, translate 260ms ${EASE}; transition-delay: calc(var(--k, 0) * 35ms); }
  @starting-style { [data-gm-area] { opacity: 0; translate: 0 -4px; } }
  [data-gm-prev][data-state="in"] [data-gm-title] { animation: gm-rise 200ms ${EASE} 60ms backwards; }
  [data-gm-prev][data-state="in"] [data-gm-cover] {
    animation: gm-cover 300ms ${EASE} backwards;
    animation-delay: calc(80ms + var(--k, 0) * 35ms);
  }
  [data-gm-prev][data-state="in"] [data-gm-foot] { animation: gm-foot 180ms ${EASE} 220ms backwards; }
  [data-gm-prev][data-state="out"] { animation: gm-out 110ms ${EASE} forwards; }
}
@keyframes gm-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes gm-cover { from { clip-path: inset(100% 0 0 0); translate: 0 8px; } to { clip-path: inset(-20px); translate: 0 0; } }
@keyframes gm-foot { from { opacity: 0; translate: 0 4px; } }
@keyframes gm-out { to { opacity: 0; translate: 0 -6px; } }
`;
