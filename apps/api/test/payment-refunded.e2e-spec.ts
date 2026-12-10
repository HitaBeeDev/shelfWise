import { randomUUID } from "node:crypto";

import { setup } from "./payment-refunded.fixture.js";

describe("charge refunded (database) · refund reconciliation", () => {
  const fixture = setup();
  const { book, orderWith, tag, refunded, status, stock, invalidated } = fixture;

  it("refunds an order before dispatch and puts its copies back, once", async () => {
    for (const s of ["PAID", "FULFILLED"] as const) {
      await fixture.prisma.product.update({ where: { id: book }, data: { stock: 5 } });
      const id = await orderWith(s);
      const eventId = `evt_ref_${tag}_${s}`;
      await refunded(id, { eventId }).expect(204);
      expect(await status(id)).toBe("REFUNDED");
      expect(await stock()).toBe(7);
      await refunded(id, { eventId }).expect(204); // Stripe redelivers
      await refunded(id).expect(204); // another event for the same charge
      expect(await stock()).toBe(7); // not twice
    }
    expect(invalidated).toEqual([
      ["books", `book:refunded-${tag}`],
      ["books", `book:refunded-${tag}`],
    ]);
  });

  it("★ after dispatch: REFUNDED, but the stock waits for the returned copy", async () => {
    for (const s of ["SHIPPED", "DELIVERED"] as const) {
      const id = await orderWith(s);
      await refunded(id).expect(204);
      expect(await status(id)).toBe("REFUNDED");
    }
    expect(await stock()).toBe(5);
    expect(invalidated).toEqual([]);
  });

  it("leaves the order as it is for a partial refund", async () => {
    const id = await orderWith("PAID");
    await refunded(id, { amountRefunded: 500 }).expect(204);
    expect(await status(id)).toBe("PAID");
    expect(await stock()).toBe(5);
  });

  it("changes nothing for an order that was never captured, or a payment it doesn't know", async () => {
    const id = await orderWith("PENDING");
    await refunded(id).expect(204);
    expect(await status(id)).toBe("PENDING");
    await refunded(randomUUID()).expect(204); // no order with that PaymentIntent
    expect(await stock()).toBe(5);
  });
});
