import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * The last searches typed in this browser, newest first, shown when the visitor clicks
 * into the empty search box (CHECKLIST 25.3). They never leave the browser: no request
 * carries them and the API keeps nothing per visitor. "Clear" in the box deletes them.
 *
 * Storage can be missing or blocked (private mode, full quota): every access is
 * guarded, and no history is the same as an empty one.
 */
export const RECENT_SEARCHES_MAX = 5;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Same-tab listeners: the `storage` event only fires in other tabs. */
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

const normalise = (q: string) => q.trim().replace(/\s+/g, " ");
const sameQuery = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function readRecentSearches(
  storage: Pick<Storage, "getItem"> | undefined = safeStorage(),
): string[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEYS.recentSearches) ?? "[]");
    return Array.isArray(parsed)
      ? parsed
          .filter((q): q is string => typeof q === "string" && q.trim() !== "")
          .slice(0, RECENT_SEARCHES_MAX)
      : [];
  } catch {
    return [];
  }
}

/**
 * Moves `query` to the front, as typed this time; the same words in another case count
 * as one. The oldest falls off past the limit.
 */
export function rememberSearch(
  query: string,
  storage: Store | undefined = safeStorage(),
): string[] {
  const q = normalise(query);
  if (!q) return readRecentSearches(storage);
  const next = [q, ...readRecentSearches(storage).filter((x) => !sameQuery(x, q))].slice(
    0,
    RECENT_SEARCHES_MAX,
  );
  try {
    storage?.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(next));
  } catch {
    // Full or blocked: the list just isn't kept.
  }
  notify();
  return next;
}

export function clearRecentSearches(
  storage: Pick<Storage, "removeItem"> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(STORAGE_KEYS.recentSearches);
  } catch {
    // Blocked storage: nothing was kept.
  }
  notify();
}

/** For `useSyncExternalStore`: this tab's writes and other tabs' (`storage` event). */
export function subscribeRecentSearches(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.recentSearches || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The raw stored string, stable between writes, for `useSyncExternalStore`. */
export function recentSearchesSnapshot(): string {
  try {
    return safeStorage()?.getItem(STORAGE_KEYS.recentSearches) ?? "";
  } catch {
    return "";
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
