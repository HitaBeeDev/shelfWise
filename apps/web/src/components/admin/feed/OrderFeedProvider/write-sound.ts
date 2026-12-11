import { STORAGE_KEYS } from "@/lib/storage-keys";

import { soundListeners } from "./OrderFeedProvider.constants";

export function writeSound(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEYS.adminFeedSound, on ? "on" : "off");
  } catch {
    // Storage blocked: nothing to remember it in.
  }
  for (const listener of soundListeners) listener();
}
