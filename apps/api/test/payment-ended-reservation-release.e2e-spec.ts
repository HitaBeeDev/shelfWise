import { setup } from "./payment-ended.fixture.js";

describe("payment failed or cancelled (database) · reservation release", () => {
  const { order, books, authorise, stock, invalidated, tag, cancel, row } = setup();

  it("★ gives the reserved copies back, once, when an authorised payment is cancelled", async () => {
    const { orderId, total } = await order([
      [books.a, 2],
      [books.b, 3],
    ]);
    await authorise(orderId, total).expect(204);
    expect(await stock()).toEqual({ [books.a]: 8, [books.b]: 7 }); // reserved
    invalidated.length = 0; // the reservation refreshed the pages too

    const eventId = `evt_end_${tag}_lapsed`;
    await cancel(orderId, { eventId }).expect(204); // authorisation lapsed
    expect(await row(orderId)).toMatchObject({
      status: "CANCELLED",
      cancelReason: "PAYMENT_FAILED",
    });
    expect(await stock()).toEqual({ [books.a]: 10, [books.b]: 10 }); // back on the shelf
    expect(invalidated).toEqual([
      expect.arrayContaining(["books", `book:ended-${tag}-a`, `book:ended-${tag}-b`]),
    ]);

    await cancel(orderId, { eventId }).expect(204); // Stripe redelivers
    await cancel(orderId).expect(204); // another event for the same payment
    expect(await stock()).toEqual({ [books.a]: 10, [books.b]: 10 }); // not twice
  });
});
