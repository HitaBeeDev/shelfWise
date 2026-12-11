import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import type { AuthUser } from "@shelfwise/shared";
import { Server } from "socket.io";
// eslint-disable-next-line no-restricted-imports -- plays the client against a real server
import { io } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setSession } from "../session-store";
import { jwt, subjectOf } from "./fresh-token.fixtures";
import { socketAuth } from "./socket-auth";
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
});
