import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeApi, fakeLocks, openTab, settle } from "./refresh.tabs.fixtures";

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
});
