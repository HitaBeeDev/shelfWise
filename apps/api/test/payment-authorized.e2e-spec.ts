import { setup } from "./payment-authorized.fixture.js";

describe("payment authorised (database) · reservation", () => {
  const fixture = setup();
  const { order, books, api, authorised, stock, status, captures, invalidated, tag } = fixture;

  it("reserves the stock, authorises the order, empties the bought books from the cart, queues the capture", async () => {
    const { orderId, total, cookie } = await order([
      [books.a, 2],
      [books.b, 1],
    ]);
    // Meanwhile, in another tab: one more book.
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: books.c })
      .expect(200);

    const before = Date.now();
    await authorised(orderId, total).expect(204);

    expect(await stock()).toEqual({ [books.a]: 8, [books.b]: 9, [books.c]: 10 });
    expect(await status(orderId)).toBe("AUTHORIZED");
    // The capture watch counts the ~7-day authorisation from here.
    const { authorizedAt } = await fixture.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { authorizedAt: true },
    });
    expect(authorizedAt!.getTime()).toBeGreaterThanOrEqual(before - 1000);
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect(
      (cart.body as { items: { product: { id: string } }[] }).items.map((i) => i.product.id),
    ).toEqual([books.c]);
    expect(captures).toEqual([orderId]);
    expect(invalidated).toEqual([
      expect.arrayContaining(["books", `book:authorized-${tag}-a`, `book:authorized-${tag}-b`]),
    ]);
  });

  it("does it once: the same event again, or another event for the same payment, changes nothing", async () => {
    const { orderId, total } = await order([[books.a, 1]]);
    const eventId = `evt_auth_${tag}_once`;
    await authorised(orderId, total, { eventId }).expect(204);
    await authorised(orderId, total, { eventId }).expect(204); // Stripe redelivers
    await authorised(orderId, total).expect(204); // a second event, new id
    expect((await stock())[books.a]).toBe(9);
    expect(captures).toEqual([orderId]);
  });

  it("reserves nothing when the event doesn't match the order (amount, PaymentIntent)", async () => {
    const { orderId, total } = await order([[books.a, 1]]);
    await authorised(orderId, total - 1).expect(204);
    await authorised(orderId, total, { paymentIntent: "pi_someone_else" }).expect(204);
    expect((await stock())[books.a]).toBe(10);
    expect(await status(orderId)).toBe("PENDING");
    expect(captures).toEqual([]);
  });
});
