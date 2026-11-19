import { DISMISSED_MAX } from "@shelfwise/shared";

import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * A guest's "Not interested" books (CHECKLIST 25.2): product ids, newest first, at most
 * `DISMISSED_MAX`, in localStorage. Written only when the visitor clicks "Not
 * interested", so it's a choice they made; sent as `?hidden=` with the homepage's
 * request and never stored by the API. Signed in, the account keeps them instead.
 */

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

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

export function addDismissed(id: string, storage: Store | undefined = safeStorage()): void {
  write([id, ...readDismissed(storage).filter((x) => x !== id)].slice(0, DISMISSED_MAX), storage);
}

export function removeDismissed(id: string, storage: Store | undefined = safeStorage()): void {
  write(
    readDismissed(storage).filter((x) => x !== id),
    storage,
  );
}

export function clearDismissed(storage: Store | undefined = safeStorage()): void {
  write([], storage);
}

function write(ids: string[], storage: Store | undefined): void {
  try {
    if (ids.length === 0) storage?.removeItem(STORAGE_KEYS.dismissed);
    else storage?.setItem(STORAGE_KEYS.dismissed, JSON.stringify(ids));
  } catch {
    // Full or blocked: the book just isn't remembered as hidden.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
