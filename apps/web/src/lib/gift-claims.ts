import { STORAGE_KEYS } from "./storage-keys";

/**
 * The undo tokens for "bought" marks this browser made on shared lists (CHECKLIST 25.6):
 * `shelfwise:gift-claims:<share token>` → { productId: claimToken }. Only this browser can
 * take its marks back. Storage can be off or full: then marks still work, without undo.
 */
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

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

export function saveClaimToken(
  shareToken: string,
  productId: string,
  claimToken: string,
  storage: Store | undefined = safeStorage(),
): void {
  write(shareToken, { ...readClaimTokens(shareToken, storage), [productId]: claimToken }, storage);
}

export function forgetClaimToken(
  shareToken: string,
  productId: string,
  storage: Store | undefined = safeStorage(),
): void {
  const { [productId]: _gone, ...rest } = readClaimTokens(shareToken, storage);
  write(shareToken, rest, storage);
}

function write(shareToken: string, tokens: Record<string, string>, storage: Store | undefined) {
  try {
    if (Object.keys(tokens).length === 0) storage?.removeItem(STORAGE_KEYS.giftClaims(shareToken));
    else storage?.setItem(STORAGE_KEYS.giftClaims(shareToken), JSON.stringify(tokens));
  } catch {
    // No storage: the mark stands, this browser just can't undo it.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
