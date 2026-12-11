import { type WritableStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

export function writeDismissed(ids: string[], storage: WritableStorage | undefined): void {
  try {
    if (ids.length === 0) storage?.removeItem(STORAGE_KEYS.dismissed);
    else storage?.setItem(STORAGE_KEYS.dismissed, JSON.stringify(ids));
  } catch {
    // Full or blocked: the book just isn't remembered as hidden.
  }
}
