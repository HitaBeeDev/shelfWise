"use client";

import { useEffect, useRef, useState } from "react";

import type { SaveStatus } from "./save-status.types";

const SAVED_MS = 1600;

/**
 * Refused changes return to the saved state; `status` "failed" is for the caller to
 * explain.
 */
export function useSavedToggle(saved: boolean, save: (next: boolean) => Promise<unknown>) {
  const [pending, setPending] = useState<boolean | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = async () => {
    if (pending !== null) return;
    clearTimeout(timer.current);
    setStatus("idle");
    setPending(!saved);
    try {
      await save(!saved);
      setStatus("saved");
      timer.current = setTimeout(() => setStatus("idle"), SAVED_MS);
    } catch {
      setStatus("failed");
    } finally {
      setPending(null);
    }
  };

  return { on: pending ?? saved, busy: pending !== null, status, toggle };
}
