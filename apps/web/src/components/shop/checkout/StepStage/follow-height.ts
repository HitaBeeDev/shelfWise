import { EASE, reducedMotion } from "@/lib/motion";

import { IN_MS } from "./step-stage.constants";

/** Animates the outer box to the inner one's height whenever that changes; returns cleanup. */
export function followHeight(outer: HTMLElement, inner: HTMLElement) {
  let last = inner.offsetHeight;
  const ro = new ResizeObserver(() => {
    const next = inner.offsetHeight;
    const from = last;
    last = next;
    if (from === next || reducedMotion()) return;
    outer.style.transition = "none";
    outer.style.height = `${from}px`;
    outer.style.overflow = "clip";
    void outer.offsetHeight;
    outer.style.transition = `height ${IN_MS}ms ${EASE}`;
    outer.style.height = `${next}px`;
  });
  const settle = (event: TransitionEvent) => {
    if (event.target !== outer || event.propertyName !== "height") return;
    outer.style.height = "";
    outer.style.overflow = "";
    outer.style.transition = "";
  };
  outer.addEventListener("transitionend", settle);
  ro.observe(inner);
  return () => {
    ro.disconnect();
    outer.removeEventListener("transitionend", settle);
  };
}
