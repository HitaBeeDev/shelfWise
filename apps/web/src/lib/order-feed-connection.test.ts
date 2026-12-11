import type { AdminSocketEvent } from "@shelfwise/shared";
import { afterEach, describe, expect, it } from "vitest";

import { startServer, stockLow, stop, until } from "./order-feed-connection.fixtures";
import { connectOrderFeed } from "./use-order-feed/connect-order-feed";
import { CATCH_UP_OVERLAP_MS } from "./use-order-feed/order-feed.constants";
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
});
