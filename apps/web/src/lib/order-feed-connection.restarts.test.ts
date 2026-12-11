import type { AdminSocketEvent } from "@shelfwise/shared";
import { afterEach, describe, expect, it } from "vitest";

import { startServer, stop, until } from "./order-feed-connection.fixtures";
import { connectOrderFeed } from "./use-order-feed/connect-order-feed";
import { type OrderFeedStatus } from "./use-order-feed/order-feed.types";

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
