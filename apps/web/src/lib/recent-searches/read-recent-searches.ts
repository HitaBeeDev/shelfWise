import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { RECENT_SEARCHES_MAX } from "./recent-searches.constants";

export function readRecentSearches(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEYS.recentSearches) ?? "[]");
    return Array.isArray(parsed)
      ? parsed
          .filter((q): q is string => typeof q === "string" && q.trim() !== "")
          .slice(0, RECENT_SEARCHES_MAX)
      : [];
  } catch {
    return [];
  }
}
