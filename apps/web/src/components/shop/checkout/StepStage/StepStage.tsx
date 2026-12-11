"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { reducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { followHeight } from "./follow-height";
import { OUT_MS, STEP_STAGE_CSS } from "./step-stage.constants";

/**
 * Interruptible: a step change during the fade simply retargets. Focus goes to the new
 * step's heading (`data-step-heading`), never on first load.
 */
export function StepStage({
  step,
  children,
}: {
  step: number;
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

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    return followHeight(outer, inner);
  }, []);

  return (
    <div ref={outerRef} className="[overflow-clip-margin:8px]">
      <style href="checkout-stage" precedence="default">
        {STEP_STAGE_CSS}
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
