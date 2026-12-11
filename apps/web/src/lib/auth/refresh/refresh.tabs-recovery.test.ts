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
