import { STORAGE_KEYS } from "@/lib/storage-keys";

import { listeners } from "./recently-viewed.constants";

/** For `useSyncExternalStore`: this tab's writes and other tabs' (`storage` event). */
export function subscribeRecentlyViewed(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.recentlyViewed || e.key === STORAGE_KEYS.rememberViewed) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
