import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { notify } from "./notify";

/** Forgets the books; the switch stays as it is. */
export function clearRecentlyViewed(
  storage: Pick<Storage, "removeItem"> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(STORAGE_KEYS.recentlyViewed);
  } catch {
    // Blocked storage: nothing was kept.
  }
  notify();
}
