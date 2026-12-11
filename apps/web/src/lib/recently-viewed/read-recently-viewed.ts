import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { isRememberingViews } from "./is-remembering-views";

export function readRecentlyViewed(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): string[] {
  if (!isRememberingViews(storage)) return [];
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEYS.recentlyViewed) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(0, RECENTLY_VIEWED_MAX)
      : [];
  } catch {
    return [];
  }
}
