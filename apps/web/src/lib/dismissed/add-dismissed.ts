import { DISMISSED_MAX } from "@shelfwise/shared";

import { safeStorage, type WritableStorage } from "@/lib/safe-storage";

import { readDismissed } from "./read-dismissed";
import { writeDismissed } from "./write-dismissed";

export function addDismissed(
  id: string,
  storage: WritableStorage | undefined = safeStorage(),
): void {
  writeDismissed(
    [id, ...readDismissed(storage).filter((x) => x !== id)].slice(0, DISMISSED_MAX),
    storage,
  );
}
