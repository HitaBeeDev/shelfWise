import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import type { AuthUser } from "@shelfwise/shared";
import { Server } from "socket.io";
// eslint-disable-next-line no-restricted-imports -- plays the client against a real server
import { io } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
