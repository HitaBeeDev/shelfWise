"use client";

import { useEffect, useRef } from "react";

import type { Stage } from "./GiftStudio.types";

/** After a step change the reader asked for, focus goes to the new step's heading. */
export function useHeadingFocus(stage: Stage) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);
  useEffect(() => {
    if (movedRef.current) headingRef.current?.focus({ preventScroll: true });
    movedRef.current = false;
  }, [stage]);
  return {
    headingRef,
    markMoved: () => {
      movedRef.current = true;
    },
  };
}
