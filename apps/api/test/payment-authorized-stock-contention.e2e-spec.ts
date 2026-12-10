import { setup } from "./payment-authorized.fixture.js";

describe("payment authorised (database) · stock contention", () => {
  const fixture = setup();
  const { order, books, tag, authorised, stock, cancels, emails, captures, api, status } = fixture;

  it("★ sold out meanwhile: cancels the order, takes nothing, releases the card, emails", async () => {
    const { orderId, total, cookie } = await order([
      [books.a, 2],
      [books.b, 3],
    ]);
    await fixture.prisma.product.update({ where: { id: books.b }, data: { stock: 2 } }); // sold elsewhere
    const eventId = `evt_auth_${tag}_short`;
    await authorised(orderId, total, { eventId }).expect(204);

    expect(await stock()).toMatchObject({ [books.a]: 10, [books.b]: 2 }); // a untouched too
    const row = await fixture.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(row).toMatchObject({ status: "CANCELLED", cancelReason: "OUT_OF_STOCK" });
    expect(await fixture.prisma.stripeEvent.count({ where: { id: eventId } })).toBe(1);
    expect(cancels).toEqual([`pi_${orderId}`]); // authorisation released: no charge, no refund
    expect(emails.sort()).toEqual([`admin-order-sold-out:${orderId}`, `order-sold-out:${orderId}`]);
    expect(captures).toEqual([]);
    // The cart keeps the books: it shows them as sold out instead.
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect((cart.body as { items: unknown[] }).items).toHaveLength(2);

    // Stripe redelivers: nothing happens a second time.
    await authorised(orderId, total, { eventId }).expect(204);
    expect(cancels).toHaveLength(1);
    expect(emails).toHaveLength(2);
  });

  it("still cancels the order and queues the emails when Stripe can't be reached", async () => {
    const { orderId, total } = await order([[books.b, 3]]);
    await fixture.prisma.product.update({ where: { id: books.b }, data: { stock: 1 } });
    fixture.cancelFails = true;
    await authorised(orderId, total).expect(204); // committed; the failure is logged
    expect(await status(orderId)).toBe("CANCELLED");
    expect(emails).toHaveLength(2);
  });

  it("★ sells the last 3 copies exactly once: 10 orders authorised at the same moment → 3 succeed", async () => {
    await fixture.prisma.product.update({ where: { id: books.c }, data: { stock: 3 } });
    const orders = [];
    for (let i = 0; i < 10; i++) orders.push(await order([[books.c, 1]])); // each sees 3 in stock
    const responses = await Promise.all(orders.map((o) => authorised(o.orderId, o.total)));
    expect(responses.map((r) => r.status)).toEqual(Array(10).fill(204));
    expect((await stock())[books.c]).toBe(0); // never negative
    const statuses = await Promise.all(orders.map((o) => status(o.orderId)));
    expect(statuses.filter((s) => s === "AUTHORIZED")).toHaveLength(3);
    expect(statuses.filter((s) => s === "CANCELLED")).toHaveLength(7); // released, not charged
    expect(cancels).toHaveLength(7);
    expect(captures.sort()).toEqual(
      orders
        .filter((_, i) => statuses[i] === "AUTHORIZED")
        .map((o) => o.orderId)
        .sort(),
    );
  });
});
