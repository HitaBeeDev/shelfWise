import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { isRememberingViews } from "./is-remembering-views";

/** Switch and list as one stable string, for `useSyncExternalStore`. "" on the server. */
export function recentlyViewedSnapshot(): string {
  const storage = safeStorage();
  if (!isRememberingViews(storage)) return "off";
  try {
    return `on:${storage?.getItem(STORAGE_KEYS.recentlyViewed) ?? ""}`;
  } catch {
    return "on:";
  }
}
