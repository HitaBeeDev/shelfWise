import { safeStorage, type WritableStorage } from "@/lib/safe-storage";

import { readDismissed } from "./read-dismissed";
import { writeDismissed } from "./write-dismissed";

export function removeDismissed(
  id: string,
  storage: WritableStorage | undefined = safeStorage(),
): void {
  writeDismissed(
    readDismissed(storage).filter((x) => x !== id),
    storage,
  );
}
