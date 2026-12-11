"use client";

import { type RefObject, useEffect, useRef } from "react";

/** Focus once on mount, quietly: the suggestions stay closed until the reader acts. */
export function useQuietFocus(
  focusOnMount: boolean | undefined,
  inputRef: RefObject<HTMLInputElement | null>,
) {
  const quietFocus = useRef(false);
  useEffect(() => {
    if (!focusOnMount) return;
    quietFocus.current = true;
    inputRef.current?.focus({ preventScroll: true });
  }, [focusOnMount, inputRef]);
  return quietFocus;
}
