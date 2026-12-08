import { refreshAccessToken } from "./refresh";
import { getAccessToken } from "./session-store";

/** Refresh this long before expiry: covers clock skew and the handshake's round trip. */
export const EXPIRY_MARGIN_MS = 30_000;

/**
 * When a JWT expires (its `exp`, in ms), or null when the token isn't a JWT we can read
 * (an opaque test token): then the server decides.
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
 * For connections that authenticate once per (re)connect: the API disconnects a socket
 * when its token expires, so the reconnect would otherwise always send a dead token.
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
 * A function, not a static `auth: { token }`, so every (re)connect carries a fresh token.
 */
export function socketAuth(cb: (data: { token: string | null }) => void): void {
  void freshAccessToken().then((token) => cb({ token }));
}
