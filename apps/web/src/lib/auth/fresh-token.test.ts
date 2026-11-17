import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import type { AuthUser } from "@shelfwise/shared";
import { Server } from "socket.io";
// eslint-disable-next-line no-restricted-imports -- plays the client against a real server
import { io } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EXPIRY_MARGIN_MS, freshAccessToken, socketAuth, tokenExpiresAt } from "./fresh-token";
import { setSession } from "./session-store";

const refresh = vi.hoisted(() => ({ next: null as string | null, calls: 0 }));
vi.mock("./refresh", async () => {
  const store = await import("./session-store");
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

/** A JWT-shaped token expiring at `expMs` (the signature doesn't matter to the client). */
function jwt(expMs: number, id = "x"): string {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "HS256" })}.${part({ sub: id, exp: Math.floor(expMs / 1000) })}.sig`;
}

const subjectOf = (token: string) =>
  (JSON.parse(atob(token.split(".")[1]!)) as { sub: string }).sub;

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

/**
 * ★ The real thing: a Socket.IO server that, like the API, accepts only unexpired tokens
 * and disconnects a socket at its token's expiry. The client reconnects across that.
 */
describe("socketAuth with a real Socket.IO server", () => {
  const http = createServer();
  const server = new Server(http);
  const seen: string[] = [];
  let url = "";

  beforeEach(async () => {
    seen.length = 0;
    server.of("/admin").use((socket, next) => {
      const token = (socket.handshake.auth as { token?: string }).token ?? "";
      seen.push(token);
      const exp = tokenExpiresAt(token);
      if (exp === null || exp <= Date.now()) return next(new Error("Admins only"));
      next();
    });
    await new Promise<void>((resolve) => http.listen(0, () => resolve()));
    url = `http://localhost:${(http.address() as AddressInfo).port}/admin`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => {
      void server.close(() => resolve());
    });
  });

  it("★ sends a fresh token on every (re)connect, so a reconnect after expiry succeeds", async () => {
    setSession({ accessToken: jwt(Date.now() + 10 * 60_000, "first"), user: USER });
    const socket = io(url, { auth: socketAuth, transports: ["websocket"], reconnection: false });
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", resolve);
        socket.once("connect_error", reject);
      });

      // 15 minutes later: the token in memory has expired and the server cut the socket.
      setSession({ accessToken: jwt(Date.now() - 1_000, "first"), user: USER });
      refresh.next = jwt(Date.now() + 15 * 60_000, "second");
      for (const s of server.of("/admin").sockets.values()) s.disconnect(true);
      await new Promise((resolve) => socket.once("disconnect", resolve));

      socket.connect();
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", resolve);
        socket.once("connect_error", reject);
      });
      // Never offered the expired token: refreshed first, connected on the first try.
      expect(seen.map(subjectOf)).toEqual(["first", "second"]);
      expect(refresh.calls).toBe(1);
    } finally {
      socket.disconnect();
    }
  });

  it("a static token can't do that: the reconnect after expiry is refused", async () => {
    const token = jwt(Date.now() + 1_000, "static");
    const socket = io(url, { auth: { token }, transports: ["websocket"], reconnection: false });
    try {
      await new Promise<void>((resolve) => socket.once("connect", () => resolve()));
      await new Promise((resolve) => setTimeout(resolve, 1_100));
      for (const s of server.of("/admin").sockets.values()) s.disconnect(true);
      await new Promise((resolve) => socket.once("disconnect", resolve));
      socket.connect();
      const error = await new Promise<Error>((resolve) => socket.once("connect_error", resolve));
      expect(error.message).toBe("Admins only");
    } finally {
      socket.disconnect();
    }
  });
});
