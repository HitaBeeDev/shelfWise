import { EASE } from "@/lib/motion";

const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-sp-head] { animation: sp-rise 250ms ${EASE} backwards; }
  [data-sp-body] { animation: sp-fade 220ms ${EASE} 80ms backwards; }
}
@keyframes sp-rise { from { opacity: 0; translate: 0 6px; } }
@keyframes sp-fade { from { opacity: 0; } }
`;

export function SupportMotion() {
  return (
    <style href="support-page" precedence="default">
      {CSS}
    </style>
  );
}
