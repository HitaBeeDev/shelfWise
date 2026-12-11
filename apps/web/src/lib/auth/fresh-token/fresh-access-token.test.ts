import type { AuthUser } from "@shelfwise/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "../session-store";
import { EXPIRY_MARGIN_MS, freshAccessToken } from "./fresh-access-token";
import { jwt } from "./fresh-token.fixtures";
import { tokenExpiresAt } from "./token-expires-at";

const refresh = vi.hoisted(() => ({ next: null as string | null, calls: 0 }));

vi.mock("../refresh/refresh-access-token", async () => {
  const store = await import("../session-store");
  return {
    refreshAccessToken: () => {
      refresh.calls++;
      if (refresh.next) store.setSession({ accessToken: refresh.next, user: USER });
      else store.setSession(null);
      return Promise.resolve(refresh.next);
    },
  };
});

const USER = { id: "u1", email: "a@example.com", name: "Admin", role: "ADMIN" } as AuthUser;

beforeEach(() => {
  refresh.next = null;
  refresh.calls = 0;
});

describe("tokenExpiresAt", () => {
  it("reads a JWT's exp in ms, and null for anything else", () => {
    const exp = Date.parse("2026-11-15T12:00:00.000Z");
    expect(tokenExpiresAt(jwt(exp))).toBe(exp);
    expect(tokenExpiresAt("opaque-mock-token")).toBeNull();
    expect(tokenExpiresAt("a.%%%.c")).toBeNull();
    expect(tokenExpiresAt(`a.${Buffer.from('{"sub":"x"}').toString("base64url")}.c`)).toBeNull();
  });
});

describe("freshAccessToken", () => {
  it("keeps a token with time left, without refreshing", async () => {
    const token = jwt(Date.now() + 10 * 60_000);
    setSession({ accessToken: token, user: USER });
    expect(await freshAccessToken()).toBe(token);
    expect(refresh.calls).toBe(0);
  });

  it("★ refreshes an expired token, or one about to expire", async () => {
    refresh.next = jwt(Date.now() + 15 * 60_000, "new");
    setSession({ accessToken: jwt(Date.now() - 1_000), user: USER });
    expect(await freshAccessToken()).toBe(refresh.next);

    setSession({ accessToken: jwt(Date.now() + EXPIRY_MARGIN_MS - 1_000), user: USER });
    expect(await freshAccessToken()).toBe(refresh.next);
    expect(refresh.calls).toBe(2);
  });

  it("refreshes when there is no token yet, and gives null when signed out", async () => {
    setSession(null);
    expect(await freshAccessToken()).toBeNull();
    expect(refresh.calls).toBe(1);
  });

  it("passes opaque tokens through (the server decides)", async () => {
    setSession({ accessToken: "opaque", user: USER });
    expect(await freshAccessToken()).toBe("opaque");
    expect(refresh.calls).toBe(0);
  });
});
