import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { safeStorage, type WritableStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { isRememberingViews } from "./is-remembering-views";
import { notify } from "./notify";
import { readRecentlyViewed } from "./read-recently-viewed";

/** Moves `id` to the front (the oldest falls off past the limit); nothing when switched off. */
export function rememberViewed(
  id: string,
  storage: WritableStorage | undefined = safeStorage(),
): string[] {
  if (!isRememberingViews(storage)) return [];
  const next = [id, ...readRecentlyViewed(storage).filter((x) => x !== id)].slice(
    0,
    RECENTLY_VIEWED_MAX,
  );
  try {
    storage?.setItem(STORAGE_KEYS.recentlyViewed, JSON.stringify(next));
  } catch {
    // Full or blocked: the list just isn't kept.
  }
  notify();
  return next;
}
