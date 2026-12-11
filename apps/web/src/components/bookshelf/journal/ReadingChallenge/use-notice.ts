"use client";

import { useEffect, useRef, useState } from "react";

const CONFIRM_MS = 1800;

/** A confirmation that shows for a moment, then clears. */
export function useNotice() {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (text: string) => {
    clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => setNotice(null), CONFIRM_MS);
  };
  return [notice, show] as const;
}
