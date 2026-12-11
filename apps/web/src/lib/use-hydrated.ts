"use client";

import { useSyncExternalStore } from "react";

import { noopSubscribe } from "./noop-subscribe";

export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
