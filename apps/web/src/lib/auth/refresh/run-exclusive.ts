import { getAccessToken } from "../session-store";

/**
 * Single-flight, cross-tab token refresh.
 *
 * The API rotates the refresh token on every use and revokes the whole session if an
 * old one is reused. Two refreshes racing with the same cookie would look
 * like token theft and log the user out. Three layers prevent that:
 *
 * 1. In this tab, concurrent callers (parallel 401s, StrictMode double effects) share
 *    one promise.
 * 2. Across tabs, `navigator.locks` lets only one tab refresh at a time. A tab that waited
 *    for the lock sends the cookie the previous tab just received, so the
 *    rotation stays valid.
 * 3. The tab that refreshed broadcasts the new token. A waiting tab that already received
 *    it skips its own refresh.
 *
 * The server's ~30s grace window catches anything that slips through.
 */

export const LOCK_NAME = "shelfwise:auth-refresh";

export function runExclusive(task: (tokenBefore: string | null) => Promise<string | null>) {
  const tokenBefore = getAccessToken();
  if (typeof navigator !== "undefined" && "locks" in navigator) {
    return navigator.locks.request(LOCK_NAME, () => task(tokenBefore));
  }
  return task(tokenBefore);
}
