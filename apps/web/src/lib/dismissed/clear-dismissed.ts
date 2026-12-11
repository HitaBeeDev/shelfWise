import { safeStorage, type WritableStorage } from "@/lib/safe-storage";

import { writeDismissed } from "./write-dismissed";

export function clearDismissed(storage: WritableStorage | undefined = safeStorage()): void {
  writeDismissed([], storage);
}
