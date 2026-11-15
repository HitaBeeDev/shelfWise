import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";

import type { AdminSocketEvent } from "@shelfwise/shared";
import { Server } from "socket.io";
import { afterEach, describe, expect, it } from "vitest";

import { CATCH_UP_OVERLAP_MS, connectOrderFeed, type OrderFeedStatus } from "./use-order-feed";

/**
 * ★ The admin feed through what Render's free plan does to it (CHECKLIST 17): the API
 * goes to sleep after inactivity (connections drop), cold-starts on the next connection,
 * and restarts on every deploy. A real Socket.IO server is stopped and started again on
 * the same port; the client must come back by itself and ask for what it missed.
 */

/** A Socket.IO server with an `/admin` namespace on `port` (0: any free port). */
async function startServer(port = 0): Promise<{ io: Server; http: HttpServer; port: number }> {
  const http = createServer();
  const io = new Server(http);
  io.of("/admin"); // accepts everyone: auth isn't what's tested here
  await new Promise<void>((resolve) => http.listen(port, () => resolve()));
  return { io, http, port: (http.address() as AddressInfo).port };
}

const stop = (io: Server) =>
  new Promise<void>((resolve) => {
    void io.close(() => resolve());
  });

function stockLow(at = new Date()): AdminSocketEvent {
  return {
    name: "stock.low",
    payload: {
      productId: crypto.randomUUID(),
      slug: "a-book",
      title: "A Book",
      stock: 1,
      threshold: 3,
      at: at.toISOString(),
    },
  };
}

/** Resolves when `check()` is true, polling; fails after `ms`. */
async function until(check: () => boolean, ms: number, what: string): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

describe("connectOrderFeed across sleeps, cold starts and restarts", () => {
  const cleanups: (() => Promise<void> | void)[] = [];
  afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  });

  function connect(port: number) {
    const statuses: OrderFeedStatus[] = [];
    const reconnects: string[] = [];
    const events: AdminSocketEvent[] = [];
    const close = connectOrderFeed({
      origin: `http://localhost:${port}`,
      auth: (cb) => cb({ token: "t" }),
      refresh: () => Promise.resolve("t"),
      browser: undefined,
      onStatus: (s) => statuses.push(s),
      onReconnect: (since) => reconnects.push(since),
      onEvent: (e) => events.push(e),
    });
    cleanups.push(close);
    return { statuses, reconnects, events, last: () => statuses.at(-1) };
  }

  it("★ comes back by itself after the API slept and cold-started, and asks for what it missed", async () => {
    let server = await startServer();
    cleanups.push(() => stop(server.io));
    const feed = connect(server.port);
    await until(() => feed.last() === "live", 3_000, "first connect");

    const before = stockLow();
    server.io.of("/admin").emit(before.name, before.payload);
    await until(() => feed.events.length === 1, 2_000, "first event");

    // Render puts the instance to sleep: the server and its connections go away.
    await stop(server.io);
    const droppedAt = Date.now();
    await until(() => feed.last() === "connecting", 2_000, "the drop to be noticed");
    expect(feed.statuses).not.toContain("offline"); // still trying, not given up

    // A cold start later, the API answers again on the same address.
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    server = await startServer(server.port);
    await until(() => feed.last() === "live", 10_000, "the reconnect");

    // One catch-up, from just before the drop (minus the overlap for clock skew).
    expect(feed.reconnects).toHaveLength(1);
    const since = Date.parse(feed.reconnects[0]!);
    expect(since).toBeGreaterThanOrEqual(Date.parse(before.payload.at) - CATCH_UP_OVERLAP_MS);
    expect(since).toBeLessThanOrEqual(droppedAt - CATCH_UP_OVERLAP_MS + 1_000);

    // And it's live again.
    const after = stockLow();
    server.io.of("/admin").emit(after.name, after.payload);
    await until(() => feed.events.length === 2, 2_000, "the event after waking");
    expect(feed.events.map((e) => e.payload)).toEqual([before.payload, after.payload]);
  }, 20_000);

  it("★ reconnects after the server closes the connection (a deploy restart, an expired token)", async () => {
    const server = await startServer();
    cleanups.push(() => stop(server.io));
    const feed = connect(server.port);
    await until(() => feed.last() === "live", 3_000, "first connect");

    // Socket.IO doesn't retry a server-side close by itself; the feed must.
    for (const socket of server.io.of("/admin").sockets.values()) socket.disconnect(true);
    await until(() => feed.last() === "connecting", 2_000, "the close to be noticed");
    await until(
      () => feed.reconnects.length === 1 && feed.last() === "live",
      5_000,
      "the reconnect",
    );
  }, 10_000);

  it("stays offline once closed by the page (no reconnect after unmount)", async () => {
    const server = await startServer();
    cleanups.push(() => stop(server.io));
    const statuses: OrderFeedStatus[] = [];
    const close = connectOrderFeed({
      origin: `http://localhost:${server.port}`,
      auth: (cb) => cb({ token: "t" }),
      browser: undefined,
      onStatus: (s) => statuses.push(s),
      onReconnect: () => undefined,
      onEvent: () => undefined,
    });
    await until(() => statuses.at(-1) === "live", 3_000, "first connect");
    close();
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(server.io.of("/admin").sockets.size).toBe(0);
  });
});
