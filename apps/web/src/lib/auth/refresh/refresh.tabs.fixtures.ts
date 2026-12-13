import type { AuthUser } from "@shelfwise/shared";
import { vi } from "vitest";

/*
 * Two tabs, StrictMode, idle past token expiry, then both used: nobody
 * may be logged out. Each "tab" is its own copy of refresh.ts + session-store.ts (fresh
 * module instances), the way two browser tabs each run their own JavaScript. They share
 * what tabs share: the cookie jar, the Web Lock and a real BroadcastChannel.
 *
 * The fake API applies the real rotation rules (apps/api session-store.ts): the current
 * token rotates; the one just replaced is accepted for REFRESH_GRACE_SECONDS and answers
 * with the same new token; anything older revokes the whole session (token theft).
 */

export const USER: AuthUser = {
  id: "u1",
  email: "reader@example.test",
  name: "Rosa Reader",
  role: "CUSTOMER",
  emailVerified: true,
  demo: false,
};

export const GRACE_MS = 30_000;

export class FakeApi {
  cookie = "rt-0"; // the browser's cookie jar, shared by every tab
  current = "rt-0";
  previous: string | null = null;
  rotatedAt = 0;
  revoked = false;
  rotations = 0;
  graces = 0;
  down = false;
  private n = 0;

  /** POST /auth/refresh, with network latency, so concurrent calls really overlap. */
  readonly fetch = async (url: string): Promise<Response> => {
    if (!url.endsWith("/auth/refresh")) throw new Error(`unexpected ${url}`);
    const sent = this.cookie; // the cookie leaves with the request
    await new Promise((r) => setTimeout(r, 5));
    if (this.down) throw new TypeError("Failed to fetch");
    const now = Date.now();
    if (this.revoked) return new Response(null, { status: 401 });
    if (sent === this.current) {
      this.previous = this.current;
      this.current = `rt-${++this.n}`;
      this.rotatedAt = now;
      this.rotations++;
    } else if (sent === this.previous && now - this.rotatedAt <= GRACE_MS) {
      this.graces++; // another tab got there first: same answer
    } else {
      this.revoked = true; // an old token came back: treated as stolen
      return new Response(null, { status: 401 });
    }
    this.cookie = this.current; // Set-Cookie
    return Response.json({ accessToken: `at-${this.current}`, user: USER });
  };
}

/** `navigator.locks.request`: one holder at a time, in order (what browsers do per origin). */
export function fakeLocks() {
  let tail = Promise.resolve();
  return {
    request<T>(_name: string, task: () => Promise<T>): Promise<T> {
      const run = tail.then(task);
      tail = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
  };
}

export type Tab = {
  refresh: typeof import("./refresh-access-token");
  store: typeof import("../session-store");
};

/**
 * A tab opening: its own module instances, then what AuthProvider does on mount (the
 * session starts "loading", so it refreshes once, which also starts listening to the
 * other tabs). StrictMode mounts twice; both calls share one refresh.
 */
export async function openTab(): Promise<Tab> {
  vi.resetModules();
  const refresh = await import("./refresh-access-token");
  const store = await import("../session-store");
  await Promise.all([refresh.refreshAccessToken(), refresh.refreshAccessToken()]);
  return { refresh, store };
}

/** Lets BroadcastChannel messages arrive (they are delivered on later turns). */
export const settle = () => new Promise((r) => setTimeout(r, 30));
