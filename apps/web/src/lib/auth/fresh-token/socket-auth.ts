import { freshAccessToken } from "./fresh-access-token";

/**
 * A function, not a static `auth: { token }`, so every (re)connect carries a fresh token.
 */
export function socketAuth(cb: (data: { token: string | null }) => void): void {
  void freshAccessToken().then((token) => cb({ token }));
}
