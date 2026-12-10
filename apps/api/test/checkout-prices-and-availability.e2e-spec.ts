import { type ApiErrorBody, checkoutResponseSchema, orderTotals } from "@shelfwise/shared";

import { setup } from "./checkout.fixture.js";

describe("POST /checkout (database) · prices and availability", () => {
  const fixture = setup();
  const { guestWith, books, checkout, input, gateway, ordersFor } = fixture;

  it("★ can't be talked into another total by a tampered body", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    const honest = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const tampered = checkoutResponseSchema.parse(
      (
        await checkout(cookie, {
          ...input,
          totalCents: 1,
          subtotalCents: 1,
          shippingCents: 0,
          vatCents: 0,
          amount: 1,
          currency: "usd",
          priceCents: 1,
          discount: 100,
          couponCode: "FREE",
          items: [{ productId: books.a, quantity: 1, unitPriceCents: 1 }],
          totals: { totalCents: 1 },
        }).expect(201)
      ).body,
    );
    expect(honest.totals).toEqual(orderTotals(1299, "STANDARD")); // 12,99 € + 3,95 € shipping
    expect(tampered.totals).toEqual(honest.totals);
    expect(gateway.calls.map((c) => c.amountCents)).toEqual([
      honest.totals.totalCents,
      honest.totals.totalCents,
    ]);
    const order = await fixture.prisma.order.findUniqueOrThrow({
      where: { id: tampered.orderId },
      include: { items: true },
    });
    expect(order.totalCents).toBe(honest.totals.totalCents);
    expect(order.items.map((i) => i.unitPriceCents)).toEqual([1299]);
  });

  it("prices from the book at checkout time, not from when it was added to the cart", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    await fixture.prisma.product.update({ where: { id: books.a }, data: { priceCents: 1499 } });
    const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    expect(body.totals.subtotalCents).toBe(1499);
  });

  it("charges express shipping when chosen, from the server's table", async () => {
    const cookie = await guestWith([[books.b, 2]]);
    const body = checkoutResponseSchema.parse(
      (await checkout(cookie, { ...input, shippingMethod: "EXPRESS" }).expect(201)).body,
    );
    expect(body.totals).toEqual(orderTotals(4800, "EXPRESS"));
    expect(body.totals.shippingCents).toBe(795);
  });

  it("refuses an empty or missing cart, sold-out books and too few copies, creating nothing", async () => {
    const before = await ordersFor();
    const noCart = await checkout(null).expect(400);
    expect((noCart.body as ApiErrorBody).message).toBe("Your cart is empty.");
    const empty = await guestWith([]);
    await checkout(empty).expect(400);

    const soldOut = await guestWith([[books.c, 1]]);
    await fixture.prisma.product.update({ where: { id: books.c }, data: { stock: 0 } });
    const soldOutRes = await checkout(soldOut).expect(409);
    expect((soldOutRes.body as ApiErrorBody).message).toMatch(/^Sold out: Checkout c /);

    await fixture.prisma.product.update({ where: { id: books.c }, data: { stock: 1 } });
    const short = await guestWith([[books.a, 5]]);
    await fixture.prisma.product.update({ where: { id: books.a }, data: { stock: 3 } });
    // The cart read would lower 5 → 3; checkout must not order 5 either.
    const shortRes = await checkout(short).expect(409);
    expect((shortRes.body as ApiErrorBody).message).toMatch(/^Not enough stock for: Checkout a /);

    expect(await ordersFor()).toBe(before);
    expect(gateway.calls).toEqual([]);
  });
});
