import type { ProductSummary, Shipment, WishlistList } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { currentShipment, orderableWishlistBooks } from "./AccountOverview";

const book = (id: string, stock: number) => ({ id, stock }) as ProductSummary;
const entry = (b: ProductSummary, addedAt: string) =>
  ({ productId: b.id, addedAt, book: b }) as WishlistList["items"][number];
const list = (items: WishlistList["items"]) => ({ items }) as WishlistList;

describe("orderableWishlistBooks", () => {
  it("keeps the books in stock, newest first, each edition once, at most three", () => {
    const a = book("a", 2);
    const b = book("b", 0);
    const c = book("c", 5);
    const d = book("d", 1);
    const e = book("e", 1);
    const lists = [
      list([entry(a, "2026-11-30T10:00:00Z"), entry(b, "2026-11-29T10:00:00Z")]),
      list([
        entry(a, "2026-11-01T10:00:00Z"),
        entry(c, "2026-11-28T10:00:00Z"),
        entry(d, "2026-11-27T10:00:00Z"),
        entry(e, "2026-11-26T10:00:00Z"),
      ]),
    ];
    expect(orderableWishlistBooks(lists).map((x) => x.id)).toEqual(["a", "c", "d"]);
  });

  it("is empty when nothing can be ordered", () => {
    expect(orderableWishlistBooks([list([entry(book("b", 0), "2026-11-29T10:00:00Z")])])).toEqual(
      [],
    );
  });
});

describe("currentShipment", () => {
  const parcel = (id: string, shippedAt: string, status: Shipment["status"]) =>
    ({ id, shippedAt, status }) as Shipment;

  it("shows the parcel still on its way before a delivered one", () => {
    const shipments = [
      parcel("first", "2026-11-20T10:00:00Z", "IN_TRANSIT"),
      parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
    ];
    expect(currentShipment(shipments)?.id).toBe("first");
  });

  it("all delivered: the latest; none yet: nothing", () => {
    const shipments = [
      parcel("first", "2026-11-20T10:00:00Z", "DELIVERED"),
      parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
    ];
    expect(currentShipment(shipments)?.id).toBe("second");
    expect(currentShipment([])).toBeUndefined();
  });
});
