import { refreshAccessToken } from "./refresh";
import { getAccessToken } from "./session-store";

/** Refresh this long before expiry: covers clock skew and the handshake's round trip. */
export const EXPIRY_MARGIN_MS = 30_000;

/**
 * When a JWT expires (its `exp`, in ms), or null when the token isn't a JWT we can read
 * (the mock API's opaque tokens): then the server decides, as before.
 */
export function tokenExpiresAt(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(base64)) as { exp?: unknown };
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * ★ An access token that will still be valid when the server checks it (CHECKLIST 17):
 * the one in memory if it has more than EXPIRY_MARGIN_MS left, else a refreshed one
 * (single-flight and cross-tab, `refresh.ts`). Null when signed out. Never throws.
 *
 * For connections that authenticate once per (re)connect, like the admin live feed: the
 * API disconnects a socket when its token expires, so the reconnect right after would
 * otherwise always send a dead token, be refused, and only then refresh.
 */
export async function freshAccessToken(now: () => number = Date.now): Promise<string | null> {
  const token = getAccessToken();
  if (token) {
    const expiresAt = tokenExpiresAt(token);
    if (expiresAt === null || expiresAt - now() > EXPIRY_MARGIN_MS) return token;
  }
  return refreshAccessToken();
}

/**
 * Socket.IO's `auth` option **as a function**: Socket.IO calls it before every
 * (re)connect and waits for the callback, so each handshake carries a fresh token. A
 * static `auth: { token }` would keep sending the first token, and every reconnect after
 * its 15 minutes would fail.
 */
export function socketAuth(cb: (data: { token: string | null }) => void): void {
  void freshAccessToken().then((token) => cb({ token }));
}
