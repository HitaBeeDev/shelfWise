import { DISMISSED_MAX } from "@shelfwise/shared";

import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * Written only when the visitor clicks "Not interested", and never stored by the API.
 */

export function readDismissed(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEYS.dismissed) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(0, DISMISSED_MAX)
      : [];
  } catch {
    return [];
  }
}
