import { safeStorage } from "@/lib/safe-storage";

import { STORAGE_KEYS } from "../storage-keys";

/**
 * The undo tokens for "bought" marks this browser made on shared lists:
 * `shelfwise:gift-claims:<share token>` → { productId: claimToken }. Only this browser can
 * take its marks back. Storage can be off or full: then marks still work, without undo.
 */

export function readClaimTokens(
  shareToken: string,
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): Record<string, string> {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.giftClaims(shareToken));
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((e): e is [string, string] => typeof e[1] === "string"),
    );
  } catch {
    return {};
  }
}
