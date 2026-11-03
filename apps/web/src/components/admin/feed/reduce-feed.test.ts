import { describe, expect, it } from "vitest";

import { type FeedItem, reduceFeed } from "./OrderFeedProvider";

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
