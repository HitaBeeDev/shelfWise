import { type AuthResponse, authResponseSchema } from "@shelfwise/shared";

import { API_BASE_URL } from "@/lib/env";

import { getAccessToken, getSession, setSession } from "./session-store";

/**
 * ★ Single-flight, cross-tab token refresh.
 *
 * The API rotates the refresh token on every use and revokes the whole session if an
 * old one is reused (Phase 10.1). Two refreshes racing with the same cookie would look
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
 * The server's ~30s grace window (10.1) catches anything that slips through.
 */

const LOCK_NAME = "shelfwise:auth-refresh";
const CHANNEL_NAME = "shelfwise:auth";

type AuthMessage = { type: "refreshed"; session: AuthResponse } | { type: "signed-out" };

let inflight: Promise<string | null> | null = null;
let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<AuthMessage>) => {
      if (event.data.type === "refreshed") setSession(event.data.session);
      else setSession(null);
    };
  }
  return channel;
}

/** Tell other tabs about a sign-in, refresh or sign-out that happened in this tab. */
export function broadcastSession(session: AuthResponse | null) {
  const message: AuthMessage = session ? { type: "refreshed", session } : { type: "signed-out" };
  getChannel()?.postMessage(message);
}

/** Resolves to a fresh access token, or null when the user is signed out. Never throws. */
export function refreshAccessToken(): Promise<string | null> {
  getChannel(); // start listening before the first refresh, so broadcasts aren't missed
  inflight ??= runExclusive(refreshOnce).finally(() => {
    inflight = null;
  });
  return inflight;
}

function runExclusive(task: (tokenBefore: string | null) => Promise<string | null>) {
  const tokenBefore = getAccessToken();
  if (typeof navigator !== "undefined" && "locks" in navigator) {
    return navigator.locks.request(LOCK_NAME, () => task(tokenBefore));
  }
  return task(tokenBefore);
}

async function refreshOnce(tokenBefore: string | null): Promise<string | null> {
  // Another tab refreshed while this one waited for the lock and broadcast the result.
  const current = getAccessToken();
  if (current && current !== tokenBefore) return current;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Network failure (API asleep on Render, offline): the cookie may be perfectly good,
    // so this isn't a sign-out. Keep the session; the request that needed the token
    // fails, and the next one refreshes again. Other tabs aren't told anything. Only a
    // tab still loading (first open) has nothing to keep and shows signed out.
    if (getSession().status === "loading") setSession(null);
    return null;
  }

  if (!res.ok) {
    setSession(null);
    broadcastSession(null);
    return null;
  }

  const parsed = authResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    setSession(null);
    return null;
  }

  setSession(parsed.data);
  broadcastSession(parsed.data);
  return parsed.data.accessToken;
}
