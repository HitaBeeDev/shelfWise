import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * The books this browser opened last, newest first (CHECKLIST 25.2, "Like what you
 * looked at"). **Opt-in**: nothing is kept until the visitor switches on "Remember books
 * I look at", and switching it off deletes the list. That keeps it a setting they chose
 * (§ 25 (2) TDDDG), like the theme, so the shop still needs no consent banner.
 *
 * Ids only, at most `RECENTLY_VIEWED_MAX`, in localStorage: it leaves the browser only as
 * the `viewed` list the homepage sends to pick similar books, and the API keeps nothing.
 * Storage can be missing or blocked (private mode, full quota): every access is
 * guarded, and no history is the same as an empty one.
 */

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Same-tab listeners: the `storage` event only fires in other tabs. */
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

export function isRememberingViews(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): boolean {
  try {
    return storage?.getItem(STORAGE_KEYS.rememberViewed) === "on";
  } catch {
    return false;
  }
}

/** Switch on, or off and forget every book remembered so far. */
export function setRememberingViews(on: boolean, storage: Store | undefined = safeStorage()): void {
  try {
    if (on) {
      storage?.setItem(STORAGE_KEYS.rememberViewed, "on");
    } else {
      storage?.removeItem(STORAGE_KEYS.rememberViewed);
      storage?.removeItem(STORAGE_KEYS.recentlyViewed);
    }
  } catch {
    // Blocked storage: there is nothing kept to begin with.
  }
  notify();
}

export function readRecentlyViewed(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): string[] {
  if (!isRememberingViews(storage)) return [];
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEYS.recentlyViewed) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(0, RECENTLY_VIEWED_MAX)
      : [];
  } catch {
    return [];
  }
}

/** Moves `id` to the front (the oldest falls off past the limit); nothing when switched off. */
export function rememberViewed(id: string, storage: Store | undefined = safeStorage()): string[] {
  if (!isRememberingViews(storage)) return [];
  const next = [id, ...readRecentlyViewed(storage).filter((x) => x !== id)].slice(
    0,
    RECENTLY_VIEWED_MAX,
  );
  try {
    storage?.setItem(STORAGE_KEYS.recentlyViewed, JSON.stringify(next));
  } catch {
    // Full or blocked: the list just isn't kept.
  }
  notify();
  return next;
}

/** Forgets the books; the switch stays as it is. */
export function clearRecentlyViewed(
  storage: Pick<Storage, "removeItem"> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(STORAGE_KEYS.recentlyViewed);
  } catch {
    // Blocked storage: nothing was kept.
  }
  notify();
}

/** For `useSyncExternalStore`: this tab's writes and other tabs' (`storage` event). */
export function subscribeRecentlyViewed(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.recentlyViewed || e.key === STORAGE_KEYS.rememberViewed) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Switch and list as one stable string, for `useSyncExternalStore`. "" on the server. */
export function recentlyViewedSnapshot(): string {
  const storage = safeStorage();
  if (!isRememberingViews(storage)) return "off";
  try {
    return `on:${storage?.getItem(STORAGE_KEYS.recentlyViewed) ?? ""}`;
  } catch {
    return "on:";
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
