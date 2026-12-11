import { safeStorage, type WritableStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { notify } from "./notify";

/**
 * Opt-in, and switching it off deletes the list. That keeps it a setting the visitor chose
 * (§ 25 (2) TDDDG), like the theme, so the shop needs no consent banner. The API keeps
 * nothing. Every storage access is guarded, since storage can be blocked.
 *
 * Switch on, or off and forget every book remembered so far.
 */
export function setRememberingViews(
  on: boolean,
  storage: WritableStorage | undefined = safeStorage(),
): void {
  try {
    if (on) {
      storage?.setItem(STORAGE_KEYS.rememberViewed, "on");
    } else {
      storage?.removeItem(STORAGE_KEYS.rememberViewed);
      storage?.removeItem(STORAGE_KEYS.recentlyViewed);
    }
  } catch {
    // Blocked storage: there is nothing kept to begin with.
  }
  notify();
}
