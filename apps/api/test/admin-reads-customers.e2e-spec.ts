import { customerListResponseSchema } from "@shelfwise/shared";

import { setup } from "./admin-reads.fixture.js";
import { testOrderNumber } from "./setup/order-number.js";

describe("admin read routes (database) · customers", () => {
  const { get, tag, customer, quietCustomer, orders } = setup();

  describe("GET /admin/customers", () => {
    const list = async (q: string) =>
      customerListResponseSchema.parse(
        (await get(`customers?q=${encodeURIComponent(q)}`).expect(200)).body,
      );

    it("★ customers by lifetime value; refunds don't count, admins aren't customers", async () => {
      const { items } = await list(tag);
      expect(items.map((c) => c.id)).toEqual([customer, quietCustomer]);
      expect(items[0]).toMatchObject({
        orderCount: 3,
        lifetimeValueCents: 5000,
        lastOrderNumber: testOrderNumber(orders.today!),
      });
      expect(items[1]).toMatchObject({
        orderCount: 0,
        lifetimeValueCents: 0,
        lastOrderNumber: null,
      });
    });

    it("treats % and _ in the search box as text, not wildcards", async () => {
      expect((await list(`${tag}%`)).items).toEqual([]);
      expect((await list(`Reader_${tag}`)).items).toEqual([]);
    });
  });
});
