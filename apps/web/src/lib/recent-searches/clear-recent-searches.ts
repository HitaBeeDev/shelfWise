import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { notify } from "./notify";

export function clearRecentSearches(
  storage: Pick<Storage, "removeItem"> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(STORAGE_KEYS.recentSearches);
  } catch {
    // Blocked storage: nothing was kept.
  }
  notify();
}
