import { safeStorage, type WritableStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS } from "@/lib/storage-keys";

import { normalise } from "./normalise";
import { notify } from "./notify";
import { readRecentSearches } from "./read-recent-searches";
import { RECENT_SEARCHES_MAX } from "./recent-searches.constants";
import { sameQuery } from "./same-query";

/**
 * Moves `query` to the front, as typed this time; the same words in another case count
 * as one. The oldest falls off past the limit.
 */
export function rememberSearch(
  query: string,
  storage: WritableStorage | undefined = safeStorage(),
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
