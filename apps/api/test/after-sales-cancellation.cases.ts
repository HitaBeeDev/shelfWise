import { orderSchema } from "@shelfwise/shared";

import { PaymentCapture } from "../src/modules/payments/payment-capture.service.js";
import type { AfterSalesFixture } from "./after-sales.fixture.js";

export function cancellationCases(fixture: AfterSalesFixture) {
  const { authorizedOrder, stock, getOrder, books, api, until, address } = fixture;

  it("★ cancels one line before capture: totals recomputed, copies back, less captured", async () => {
    const order = await authorizedOrder();
    const before = { a: await stock(books.a), b: await stock(books.b) };
    const full = await getOrder(order.orderNumber);
    const lineB = full.items.find((i) => i.productId === books.b)!;

    const after = orderSchema.parse(
      (
        await api()
          .post(`/api/v1/orders/${order.orderNumber}/cancel`)
          .send({ itemId: lineB.id })
          .expect(200)
      ).body,
    );
    expect(after.items.map((i) => i.productId)).toEqual([books.a]);
    expect(after.cancelledLines).toMatchObject([{ quantity: 2, lineTotalCents: 1800 }]);
    // €14 + €3.95 shipping (under €25 now): the one money rule.
    expect(after.totals).toMatchObject({
      subtotalCents: 1400,
      shippingCents: 395,
      totalCents: 1795,
    });
    expect(await stock(books.b)).toBe(before.b + 2);
    expect(await stock(books.a)).toBe(before.a);

    // Address can change, method can't (authorised).
    const moved = { ...address, line1: "Neue Straße 2" };
    await api()
      .patch(`/api/v1/orders/${order.orderNumber}/delivery`)
      .send({ shippingAddress: moved, shippingMethod: "EXPRESS" })
      .expect(409);
    const changed = orderSchema.parse(
      (
        await api()
          .patch(`/api/v1/orders/${order.orderNumber}/delivery`)
          .send({ shippingAddress: moved, deliveryNote: "Hinterhof" })
          .expect(200)
      ).body,
    );
    expect(changed.shippingAddress.line1).toBe("Neue Straße 2");

    // Captured for the new total, then no more cancelling.
    expect(await fixture.app.get(PaymentCapture).capture(order.orderId)).toBe("captured");
    await until(async () => (await getOrder(order.orderNumber)).status === "PAID");
    await api().post(`/api/v1/orders/${order.orderNumber}/cancel`).send({}).expect(409);
  });
}
