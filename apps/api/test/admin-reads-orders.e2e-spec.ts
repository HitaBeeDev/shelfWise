import { randomUUID } from "node:crypto";

import { adminOrderListResponseSchema, orderSchema } from "@shelfwise/shared";

import { setup } from "./admin-reads.fixture.js";
import { testOrderNumber } from "./setup/order-number.js";

describe("admin read routes (database) · orders", () => {
  const { get, email, orders, hoursAgo } = setup();

  describe("GET /admin/orders", () => {
    const list = async (query: string) =>
      adminOrderListResponseSchema.parse(
        (await get(`orders?q=${encodeURIComponent(email)}&${query}`).expect(200)).body,
      );
    const names = (items: { id: string }[]) =>
      items.map((o) => Object.keys(orders).find((k) => orders[k] === o.id));

    it("★ lists every order newest first, found by email or number", async () => {
      const all = await list("limit=100");
      expect(all.pageInfo.totalItems).toBe(7);
      expect(names(all.items).slice(0, 3)).toEqual(
        expect.arrayContaining(["today", "authorised", "justAfterMidnight"]),
      );
      expect(all.items.at(-1)!.id).toBe(orders.fortyDaysAgo);
      const number = testOrderNumber(orders.refunded!);
      const byNumber = adminOrderListResponseSchema.parse(
        (await get(`orders?q=${number.toLowerCase()}`).expect(200)).body,
      );
      expect(byNumber.items.map((o) => o.id)).toEqual([orders.refunded]);
    });

    it("filters by status and by Berlin calendar day", async () => {
      expect((await list("status=PAID&limit=100")).pageInfo.totalItems).toBe(4);
      const firstOfSeptember = await list("from=2399-09-01&to=2399-09-01&limit=100");
      expect(names(firstOfSeptember.items).sort()).toEqual(
        ["authorised", "justAfterMidnight", "today"].sort(),
      );
    });

    it("★ updatedSince: placed after it, or moved to another status after it", async () => {
      const since = hoursAgo(2).toISOString();
      const changed = await list(`updatedSince=${encodeURIComponent(since)}&limit=100`);
      expect(names(changed.items).sort()).toEqual(["authorised", "today", "twentyDaysAgo"].sort());
    });

    it("pages without repeating or skipping", async () => {
      const pages = [
        await list("limit=3&page=1"),
        await list("limit=3&page=2"),
        await list("limit=3&page=3"),
      ];
      const ids = pages.flatMap((p) => p.items.map((o) => o.id));
      expect(new Set(ids).size).toBe(7);
      expect(pages[0]!.pageInfo).toMatchObject({ totalItems: 7, totalPages: 3 });
    });
  });

  describe("GET /admin/orders/:id", () => {
    it("returns any order in full", async () => {
      const res = await get(`orders/${orders.today}`).expect(200);
      expect(orderSchema.parse(res.body)).toMatchObject({ id: orders.today, status: "PAID" });
    });

    it("is a 404 for an unknown id and for something that isn't an id", async () => {
      await get(`orders/${randomUUID()}`).expect(404);
      await get("orders/not-an-id").expect(404);
    });
  });
});
