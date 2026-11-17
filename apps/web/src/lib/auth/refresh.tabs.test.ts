import type { AuthUser } from "@shelfwise/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * ★ Two tabs, StrictMode, idle past token expiry, then both used (CHECKLIST 18): nobody
 * may be logged out. Each "tab" is its own copy of refresh.ts + session-store.ts (fresh
 * module instances), the way two browser tabs each run their own JavaScript. They share
 * what tabs share: the cookie jar, the Web Lock and a real BroadcastChannel.
 *
 * The fake API applies the real rotation rules (apps/api session-store.ts): the current
 * token rotates; the one just replaced is accepted for REFRESH_GRACE_SECONDS and answers
 * with the same new token; anything older revokes the whole session (token theft).
 */

const USER: AuthUser = {
  id: "u1",
  email: "reader@example.test",
  name: "Rosa Reader",
  role: "CUSTOMER",
  emailVerified: true,
};
const GRACE_MS = 30_000;

class FakeApi {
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
function fakeLocks() {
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

type Tab = {
  refresh: typeof import("./refresh");
  store: typeof import("./session-store");
};

/**
 * A tab opening: its own module instances, then what AuthProvider does on mount (the
 * session starts "loading", so it refreshes once, which also starts listening to the
 * other tabs). StrictMode mounts twice; both calls share one refresh.
 */
async function openTab(): Promise<Tab> {
  vi.resetModules();
  const refresh = await import("./refresh");
  const store = await import("./session-store");
  await Promise.all([refresh.refreshAccessToken(), refresh.refreshAccessToken()]);
  return { refresh, store };
}

/** Lets BroadcastChannel messages arrive (they are delivered on later turns). */
const settle = () => new Promise((r) => setTimeout(r, 30));

let api: FakeApi;

beforeEach(() => {
  api = new FakeApi();
  vi.stubGlobal("fetch", api.fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("two tabs past token expiry", () => {
  it("★ both used at once, StrictMode doubling every call: at most one refresh per tab, both signed in", async () => {
    vi.stubGlobal("navigator", { locks: fakeLocks() });
    const [a, b] = [await openTab(), await openTab()];
    await settle();
    const before = api.rotations;

    // Each tab's 401 handler refreshes, and StrictMode runs each effect twice.
    const tokens = await Promise.all([
      a.refresh.refreshAccessToken(),
      a.refresh.refreshAccessToken(),
      b.refresh.refreshAccessToken(),
      b.refresh.refreshAccessToken(),
    ]);
    await settle();

    expect(api.revoked).toBe(false);
    // One refresh per tab at most (the lock makes them take turns), never one per call.
    expect(api.rotations - before).toBeLessThanOrEqual(2);
    expect(tokens.every((t) => t !== null)).toBe(true);
    for (const tab of [a, b]) expect(tab.store.getSession().status).toBe("authenticated");
    expect(a.store.getAccessToken()).toBe(b.store.getAccessToken()); // the last broadcast wins

    // And again 15 minutes later: the chain continues, still nobody out.
    await Promise.all([a.refresh.refreshAccessToken(), b.refresh.refreshAccessToken()]);
    await settle();
    expect(api.revoked).toBe(false);
    expect(a.store.getAccessToken()).toBe(b.store.getAccessToken());
  });

  it("★ without Web Locks (an older browser), the server's grace window keeps both in", async () => {
    vi.stubGlobal("navigator", {});
    const [a, b] = [await openTab(), await openTab()];
    await settle();
    const before = api.rotations;

    // Both requests leave with the same cookie before either answer arrives.
    await Promise.all([a.refresh.refreshAccessToken(), b.refresh.refreshAccessToken()]);
    await settle();

    expect(api.rotations - before).toBe(1);
    expect(api.graces).toBe(1);
    expect(api.revoked).toBe(false);
    expect(a.store.getSession().status).toBe("authenticated");
    expect(b.store.getSession().status).toBe("authenticated");
  });

  it("a tab opened later picks up the rotated cookie, not the old one", async () => {
    vi.stubGlobal("navigator", { locks: fakeLocks() });
    const a = await openTab();
    await a.refresh.refreshAccessToken();
    const b = await openTab(); // opened later: the cookie it sends is the rotated one
    await b.refresh.refreshAccessToken();
    await settle();
    expect(api.revoked).toBe(false);
    expect(b.store.getSession().status).toBe("authenticated");
  });

  it("★ a network failure while refreshing (API asleep) doesn't sign the tab out", async () => {
    vi.stubGlobal("navigator", { locks: fakeLocks() });
    const [a, b] = [await openTab(), await openTab()];
    await settle();

    api.down = true;
    expect(await a.refresh.refreshAccessToken()).toBeNull(); // this request fails…
    await settle();
    expect(a.store.getSession().status).toBe("authenticated"); // …but the tab stays signed in
    expect(b.store.getSession().status).toBe("authenticated");

    api.down = false; // the API woke up: the next action refreshes as usual
    const fresh = await a.refresh.refreshAccessToken();
    await settle();
    expect(fresh).not.toBeNull();
    expect(api.revoked).toBe(false);
    expect(b.store.getAccessToken()).toBe(fresh);
  });

  it("a real sign-out (401) in one tab signs every tab out", async () => {
    vi.stubGlobal("navigator", { locks: fakeLocks() });
    const [a, b] = [await openTab(), await openTab()];
    await settle();
    api.revoked = true; // e.g. "sign out everywhere" from another device
    await a.refresh.refreshAccessToken();
    await settle();
    expect(a.store.getSession().status).toBe("unauthenticated");
    expect(b.store.getSession().status).toBe("unauthenticated");
  });
});
