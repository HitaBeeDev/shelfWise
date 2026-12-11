import { type WritableStorage } from "@/lib/safe-storage";

import { STORAGE_KEYS } from "../storage-keys";

export function writeClaimTokens(
  shareToken: string,
  tokens: Record<string, string>,
  storage: WritableStorage | undefined,
) {
  try {
    if (Object.keys(tokens).length === 0) storage?.removeItem(STORAGE_KEYS.giftClaims(shareToken));
    else storage?.setItem(STORAGE_KEYS.giftClaims(shareToken), JSON.stringify(tokens));
  } catch {
    // No storage: the mark stands, this browser just can't undo it.
  }
}
