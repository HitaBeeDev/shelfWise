import { describe, expect, it } from "vitest";

import { mergeMissedOrders } from "./OrderFeedProvider/merge-missed-orders";
import { type FeedItem } from "./OrderFeedProvider/OrderFeedProvider.types";
import { reduceFeed } from "./OrderFeedProvider/reduce-feed";

const at = "2026-11-03T10:00:00.000Z";
const created = (orderId: string) =>
  ({
    name: "order.created",
    payload: { orderId, number: "SW-2026-000001", totalCents: 1290, itemCount: 1, at },
  }) as const;

describe("reduceFeed", () => {
  it("adds new orders on top and updates their row as they move", () => {
    let items: FeedItem[] = [];
    items = reduceFeed(items, created("a"));
    items = reduceFeed(items, created("b"));
    items = reduceFeed(items, created("b")); // duplicate delivery is ignored
    items = reduceFeed(items, {
      name: "order.status_changed",
      payload: { orderId: "a", number: "SW-2026-000001", from: "PENDING", to: "AUTHORIZED", at },
    });
    items = reduceFeed(items, {
      name: "order.paid",
      payload: { orderId: "a", number: "SW-2026-000001", totalCents: 1290, itemCount: 1, at },
    });
    expect(items.map((i) => (i.kind === "order" ? [i.orderId, i.status] : null))).toEqual([
      ["b", "PENDING"],
      ["a", "PAID"],
    ]);
  });

  it("lists stock alerts and keeps at most 50 rows", () => {
    let items: FeedItem[] = [];
    for (let i = 0; i < 60; i++) items = reduceFeed(items, created(String(i)));
    items = reduceFeed(items, {
      name: "stock.low",
      payload: { productId: "p", slug: "s", title: "T", stock: 1, threshold: 3, at },
    });
    expect(items).toHaveLength(50);
    expect(items[0]).toMatchObject({ kind: "stock", title: "T", stock: 1 });
  });
});

describe("mergeMissedOrders", () => {
  it("puts unseen orders on top and updates the status of known ones", () => {
    const items = reduceFeed([], created("a"));
    const summary = (id: string, status: "PAID" | "PENDING") => ({
      id,
      number: "SW-2026-000002",
      status,
      email: "r@example.com",
      createdAt: at,
      totalCents: 990,
      itemCount: 1,
    });
    const merged = mergeMissedOrders(items, [summary("b", "PENDING"), summary("a", "PAID")]);
    expect(merged.map((i) => (i.kind === "order" ? [i.orderId, i.status] : null))).toEqual([
      ["b", "PENDING"],
      ["a", "PAID"],
    ]);
    expect(mergeMissedOrders(merged, [summary("b", "PENDING")])).toHaveLength(2);
  });
});
