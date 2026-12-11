import { EASE } from "@/lib/motion";

export const CART_DRAWER_CSS = `
dialog[data-cart-drawer]::backdrop { background: rgb(23 23 20 / 0.4); }
@media (prefers-reduced-motion: no-preference) {
  dialog[data-cart-drawer] {
    transition: translate 260ms ${EASE}, display 260ms allow-discrete, overlay 260ms allow-discrete;
  }
  dialog[data-cart-drawer][open] { transition-duration: 380ms; }
  dialog[data-cart-drawer]::backdrop {
    transition: opacity 200ms ${EASE}, display 200ms allow-discrete, overlay 200ms allow-discrete;
  }
  dialog[data-cart-drawer][open]::backdrop { transition-duration: 220ms; }
  dialog[data-cart-drawer][open] [data-cd-rise] {
    transition: opacity 240ms ${EASE} 140ms, translate 240ms ${EASE} 140ms;
  }
  @starting-style {
    dialog[data-cart-drawer][open] { translate: 100% 0; }
    dialog[data-cart-drawer][open]::backdrop { opacity: 0; }
    dialog[data-cart-drawer][open] [data-cd-rise] { opacity: 0; translate: 0 6px; }
  }
}
@media (prefers-reduced-motion: reduce) {
  dialog[data-cart-drawer][open] { transition: opacity 120ms linear; }
  @starting-style { dialog[data-cart-drawer][open] { opacity: 0; } }
}
`;
