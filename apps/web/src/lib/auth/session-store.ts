import type { AuthUser } from "@shelfwise/shared";

/**
 * The client session lives in memory only. The access token is never written to
 * localStorage or a readable cookie; the refresh token stays in an httpOnly cookie
 * the browser sends to `/auth/refresh`.
 */
export type Session =
  | { status: "loading"; accessToken: null; user: null }
  | { status: "authenticated"; accessToken: string; user: AuthUser }
  | { status: "unauthenticated"; accessToken: null; user: null };

const LOADING: Session = { status: "loading", accessToken: null, user: null };
const SIGNED_OUT: Session = { status: "unauthenticated", accessToken: null, user: null };

let session: Session = LOADING;
const listeners = new Set<() => void>();

export function getSession(): Session {
  return session;
}

/** Stable server snapshot for `useSyncExternalStore`: the server never knows the session. */
export function getServerSession(): Session {
  return LOADING;
}

export function getAccessToken(): string | null {
  return session.accessToken;
}

export function setSession(next: { accessToken: string; user: AuthUser } | null) {
  session = next ? { status: "authenticated", ...next } : SIGNED_OUT;
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
