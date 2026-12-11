"use client";

import { useSyncExternalStore } from "react";

import { currentMinute } from "./current-minute";
import { noMinute } from "./no-minute";
import { subscribe } from "./subscribe";

export function useCurrentMinute(): number | null {
  return useSyncExternalStore(subscribe, currentMinute, noMinute);
}
