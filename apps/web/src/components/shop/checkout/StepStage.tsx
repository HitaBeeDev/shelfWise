"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { EASE, reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** How long the outgoing step fades before the next one comes in. */
const OUT_MS = 120;
/** The incoming step's rise and the stage's change of height. */
const IN_MS = 280;

const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-co-in="next"] { animation: co-in-next ${IN_MS}ms ${EASE} backwards; }
  [data-co-in="back"] { animation: co-in-back ${IN_MS}ms ${EASE} backwards; }
}
@keyframes co-in-next { from { opacity: 0; translate: 12px 0; } }
@keyframes co-in-back { from { opacity: 0; translate: -12px 0; } }
`;

/**
 * ★ The checkout's stage: one step at a time. Moving on, the current step fades and
 * slides 12px the way it's leaving (120ms), then the next one comes in from the other
 * side (280ms); going back reverses the direction. The stage takes the new step's
 * natural height in the same 280ms (and follows its own changes, an error appearing),
 * clipped only while it moves. A step change during the fade simply retargets, so it's
 * interruptible. Focus goes to the new step's heading (`data-step-heading`), never on
 * first load. With reduced motion the step just changes.
 */
export function StepStage({
  step,
  children,
}: {
  step: number;
  /** The content for a step index. */
  children: (step: number) => ReactNode;
}) {
  const [shown, setShown] = useState(step);
  const [leaving, setLeaving] = useState(false);
  // Null until the first change: the first step is simply there, without motion or focus.
  const [direction, setDirection] = useState<"next" | "back" | null>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  // A new step asked for: note which way it goes and start the outgoing fade (during
  // render, so the old step never paints in its new state first).
  const [target, setTarget] = useState(step);
  if (step !== target) {
    setTarget(step);
    setDirection(step > shown ? "next" : "back");
    if (reducedMotion()) setShown(step);
    else setLeaving(true);
  }
  // After the fade, the step that is wanted now comes in (a later change just retargets).
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      setShown(target);
      setLeaving(false);
    }, OUT_MS);
    return () => clearTimeout(timer);
  }, [leaving, target]);

  // Focus follows the step once it is in place (not on the page's first render).
  useEffect(() => {
    if (direction === null) return;
    innerRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus();
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  // The stage glides to the content's natural height whenever it changes.
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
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
  }, []);

  return (
    <div ref={outerRef} className="[overflow-clip-margin:8px]">
      <style href="checkout-stage" precedence="default">
        {CSS}
      </style>
      <div ref={innerRef}>
        <div
          key={shown}
          data-co-in={direction ?? undefined}
          className={cn(
            "transition-[opacity,translate] duration-[120ms] ease-page motion-reduce:transition-none",
            leaving && "pointer-events-none opacity-0",
            leaving && (direction === "back" ? "translate-x-3" : "-translate-x-3"),
          )}
        >
          {children(shown)}
        </div>
      </div>
    </div>
  );
}

/**
 * A step's heading block: "Contact details." in the grotesk with the vermilion stop and
 * one line under it. The heading takes focus when its step comes in.
 */
export function StepHeading({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <header className="grid gap-1">
      <h2
        data-step-heading=""
        tabIndex={-1}
        className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] outline-none"
      >
        {title}
        <span className="text-vermilion">.</span>
      </h2>
      {lead && <p className="text-[0.9375rem] text-ink-muted">{lead}</p>}
    </header>
  );
}
