import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

/** The raw stored string, stable between writes, for `useSyncExternalStore`. */
export function recentSearchesSnapshot(): string {
  try {
    return safeStorage()?.getItem(STORAGE_KEYS.recentSearches) ?? "";
  } catch {
    return "";
  }
}
