"use client";

import { useEffect, useRef, useState } from "react";

export const CONFIRM_MS = 2400;

export function useFlash() {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    on,
    flash: () => {
      clearTimeout(timer.current);
      setOn(true);
      timer.current = setTimeout(() => setOn(false), CONFIRM_MS);
    },
  };
}
