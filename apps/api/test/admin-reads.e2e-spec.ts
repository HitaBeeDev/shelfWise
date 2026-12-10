import { adminKpisSchema } from "@shelfwise/shared";

import { AdminDashboardService } from "../src/modules/admin/admin-dashboard.service.js";
import { setup } from "./admin-reads.fixture.js";

describe("admin read routes (database) · access and kpis", () => {
  const fixture = setup("2399-07-01T10:00:00Z");
  const { get, NOW, book, oldBook } = fixture;

  it("★ admins only: a guest gets 401, a customer 403", async () => {
    fixture.role = null;
    await get("kpis").expect(401);
    fixture.role = "CUSTOMER";
    for (const route of ["kpis", "orders", "books", "inventory", "customers"]) {
      await get(route).expect(403);
    }
  });

  describe("GET /admin/kpis", () => {
    it("answers in the contract's shape", async () => {
      adminKpisSchema.parse((await get("kpis").expect(200)).body);
    });

    it("★ counts PAID and later only, by Berlin day and rolling 7 / 30 days", async () => {
      const kpis = adminKpisSchema.parse(await fixture.app.get(AdminDashboardService).kpis(NOW));
      // Refunded, authorised and 40-day-old orders don't count.
      expect(kpis.revenueCents).toEqual({ today: 3500, last7Days: 5500, last30Days: 6500 });
      expect(kpis.orders).toEqual({ today: 2, last7Days: 3, last30Days: 4 });
      expect(kpis.averageOrderValueCents).toBe(1625);
      expect(kpis.topBooks.map((t) => [t.product.id, t.unitsSold, t.revenueCents])).toEqual([
        [book, 3, 3000],
        [oldBook, 2, 1000], // inactive now, but it sold
      ]);
    });

    it("★ has a point for each of the last 30 Berlin days, oldest first", async () => {
      const { revenueSeries } = await fixture.app.get(AdminDashboardService).kpis(NOW);
      expect(revenueSeries).toHaveLength(30);
      expect(revenueSeries[0]!.date).toBe("2399-06-02");
      expect(revenueSeries.at(-1)).toEqual({ date: "2399-07-01", revenueCents: 3500, orders: 2 });
      expect(revenueSeries.find((d) => d.date === "2399-06-28")).toMatchObject({
        revenueCents: 2000,
      });
      expect(revenueSeries.find((d) => d.date === "2399-06-30")).toMatchObject({ orders: 0 });
      expect(revenueSeries.reduce((n, d) => n + d.orders, 0)).toBe(4);
    });
  });
});
