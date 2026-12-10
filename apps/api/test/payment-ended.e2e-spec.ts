import { setup } from "./payment-ended.fixture.js";

describe("payment failed or cancelled (database) · payment failure", () => {
  const fixture = setup();
  const { order, books, send, row, stock, cancel, invalidated, authorise } = fixture;

  it("keeps the order PENDING after a declined card: the customer can try another card", async () => {
    const { orderId } = await order([[books.a, 1]]);
    await send("payment_intent.payment_failed", orderId, {
      status: "requires_payment_method",
      last_payment_error: { code: "card_declined", decline_code: "insufficient_funds" },
    }).expect(204);
    expect(await row(orderId)).toMatchObject({ status: "PENDING", cancelReason: null });
    expect((await stock())[books.a]).toBe(10);
  });

  it("cancels a PENDING order whose payment was cancelled; no stock to give back", async () => {
    const { orderId } = await order([[books.a, 1]]);
    await cancel(orderId).expect(204);
    expect(await row(orderId)).toMatchObject({
      status: "CANCELLED",
      cancelReason: "PAYMENT_FAILED",
    });
    expect((await stock())[books.a]).toBe(10);
    expect(invalidated).toEqual([]);
  });

  it("leaves our own cancellations alone: the sold-out reason is kept", async () => {
    const { orderId, total } = await order([[books.a, 3]]);
    await fixture.prisma.product.update({ where: { id: books.a }, data: { stock: 1 } });
    await authorise(orderId, total).expect(204); // sold out → CANCELLED (OUT_OF_STOCK)
    await cancel(orderId).expect(204); // Stripe confirms the cancellation
    expect(await row(orderId)).toMatchObject({ status: "CANCELLED", cancelReason: "OUT_OF_STOCK" });
    expect((await stock())[books.a]).toBe(1); // nothing was reserved, nothing given back
  });

  it("changes nothing for a paid order, or for another order's PaymentIntent", async () => {
    const paid = await order([[books.a, 1]]);
    await fixture.prisma.order.update({ where: { id: paid.orderId }, data: { status: "PAID" } });
    await cancel(paid.orderId).expect(204);
    expect((await row(paid.orderId)).status).toBe("PAID");

    const other = await order([[books.b, 1]]);
    await cancel(other.orderId, { paymentIntent: "pi_someone_else" }).expect(204);
    expect((await row(other.orderId)).status).toBe("PENDING");
  });
});
