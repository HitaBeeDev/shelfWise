import { refreshAccessToken } from "../refresh/refresh-access-token";
import { getAccessToken } from "../session-store";
import { tokenExpiresAt } from "./token-expires-at";

/** Refresh this long before expiry: covers clock skew and the handshake's round trip. */
export const EXPIRY_MARGIN_MS = 30_000;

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
