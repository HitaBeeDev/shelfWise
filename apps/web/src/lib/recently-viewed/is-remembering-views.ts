import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

export function isRememberingViews(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): boolean {
  try {
    return storage?.getItem(STORAGE_KEYS.rememberViewed) === "on";
  } catch {
    return false;
  }
}
