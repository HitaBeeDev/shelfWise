import { orderSchema } from "@shelfwise/shared";

type ApiErrorBody = { message: string };

import { setup } from "./orders.fixture.js";

describe("GET /orders, /orders/:number (database) · details", () => {
  const fixture = setup();
  const { orderFor, alice, book, gone, as, api, tag, bob, nextNumber, admin } = fixture;

  it("★ shows the owner the full order, as the contract describes it", async () => {
    const authorizedAt = new Date(Date.now() - 4 * 60_000);
    const number = await orderFor(
      alice,
      5,
      [
        [book, 2],
        [gone, 1],
      ],
      { status: "PAID", authorizedAt },
    );
    await fixture.prisma.product.delete({ where: { id: gone } });

    as(alice);
    const order = orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);
    expect(order.number).toBe(number);
    expect(order.billingAddress).toBeNull(); // billed to the shipping address
    expect(order.totals).toEqual({
      subtotalCents: 1299,
      shippingCents: 395,
      shippingDiscountCents: 0,
      vatCents: 111,
      totalCents: 1694,
      giftCardCents: 0,
    });
    expect(
      order.items.map((i) => [i.productSlug, i.coverId, i.quantity, i.lineTotalCents]),
    ).toEqual([
      [`orders-${tag}-${book.slice(0, 4)}`, 42, 2, 2598],
      [null, null, 1, 1299], // deleted edition: snapshot kept, no link
    ]);
    expect(order.history.map((h) => h.status)).toEqual(["PENDING", "AUTHORIZED", "PAID"]);
    expect(order.history[1]!.at).toBe(authorizedAt.toISOString());
    expect(order.trackingNumber).toBeNull();
  });

  it("★ answers anyone else with the same 404 as a number that doesn't exist", async () => {
    const number = await orderFor(alice, 1);
    as(bob);
    const theirs = await api().get(`/api/v1/orders/${number}`).expect(404);
    const missing = await api().get("/api/v1/orders/SW-1999-999999x").expect(404);
    const unknown = await api().get(`/api/v1/orders/${nextNumber()}`).expect(404);
    for (const res of [theirs, missing, unknown]) {
      expect((res.body as ApiErrorBody).message).toBe("No order with that number.");
    }
  });

  it("lets an admin read any order by number", async () => {
    const number = await orderFor(alice, 1);
    as(admin, "ADMIN");
    const order = orderSchema.parse((await api().get(`/api/v1/orders/${number}`).expect(200)).body);
    expect(order.number).toBe(number);
  });

  it("leaves /orders/:number/status to its own route", async () => {
    const number = await orderFor(alice, 1);
    as(alice);
    const res = await api().get(`/api/v1/orders/${number}/status`).expect(200);
    expect(res.body).toEqual({ number, status: "PENDING", cancelReason: null });
  });
});
