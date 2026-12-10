import { returnSchema } from "@shelfwise/shared";

import { AdminReturnsService } from "../src/modules/orders/after-sales/returns/admin-returns.service.js";
import type { AfterSalesFixture } from "./after-sales.fixture.js";
import { shipAndDeliver } from "./after-sales-shipments.fixture.js";

export function returnCases(fixture: AfterSalesFixture) {
  const { getOrder, books, api, stock } = fixture;

  it("★ split shipment → simulated carrier delivers → return with label and partial refund", async () => {
    const { order, lineB } = await shipAndDeliver(fixture);

    // Return 1 of 2 × B.
    const ret = returnSchema.parse(
      (
        await api()
          .post(`/api/v1/orders/${order.orderNumber}/returns`)
          .send({
            items: [{ itemId: lineB.id, quantity: 1 }],
            reason: "WITHDRAWAL",
            resolution: "REFUND",
            description: "Doppelt geschenkt bekommen",
          })
          .expect(201)
      ).body,
    );
    expect(ret).toMatchObject({ status: "APPROVED", refundCents: 900, needsLabel: true });
    await api()
      .post(`/api/v1/orders/${order.orderNumber}/returns`)
      .send({
        items: [{ itemId: lineB.id, quantity: 2 }],
        reason: "WITHDRAWAL",
        resolution: "REFUND",
      })
      .expect(409); // only 1 left to return
    const label = await api()
      .get(`/api/v1/orders/${order.orderNumber}/returns/${ret.id}/label`)
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect((label.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");

    const stockB = await stock(books.b);
    const returns = fixture.app.get(AdminReturnsService);
    await returns.update(ret.id, "RECEIVED");
    expect(await stock(books.b)).toBe(stockB + 1);
    const refunded = await returns.update(ret.id, "REFUND_STARTED");
    expect(refunded.status).toBe("REFUNDED");
    expect(refunded.history.map((h) => h.status)).toEqual([
      "REQUESTED",
      "APPROVED",
      "RECEIVED",
      "REFUND_STARTED",
      "REFUNDED",
    ]);
    // A partial refund leaves the order as it is (the demo charge.refunded is processed).
    await new Promise((r) => setTimeout(r, 300));
    expect((await getOrder(order.orderNumber)).status).toBe("DELIVERED");
  });
}
