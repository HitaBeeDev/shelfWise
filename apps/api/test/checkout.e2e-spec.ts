import { checkoutResponseSchema, orderNumberSchema, orderTotals } from "@shelfwise/shared";

import { setup } from "./checkout.fixture.js";

describe("POST /checkout (database) · order snapshot", () => {
  const fixture = setup();
  const { guestWith, books, checkout, gateway, email, address, api } = fixture;

  it("creates a PENDING order with frozen lines and 7% VAT, and starts the payment", async () => {
    const cookie = await guestWith([
      [books.a, 2],
      [books.b, 1],
    ]);
    const res = await checkout(cookie).expect(201);
    const body = checkoutResponseSchema.parse(res.body);
    const subtotal = 2 * 1299 + 2400;
    expect(body.totals).toEqual(orderTotals(subtotal, "STANDARD"));
    expect(body.totals).toEqual({
      subtotalCents: 4998,
      shippingCents: 0, // free from €25
      shippingDiscountCents: 0, // no promo code
      vatCents: 327, // 4998 × 7 / 107, rounded
      totalCents: 4998,
      giftCardCents: 0, // no gift cards
    });
    expect(orderNumberSchema.safeParse(body.orderNumber).success).toBe(true);
    expect(body.clientSecret).toBe(`pi_test_${body.orderId}_secret_x`);
    expect(gateway.calls).toEqual([{ orderId: body.orderId, amountCents: 4998, email }]);

    const order = await fixture.prisma.order.findUniqueOrThrow({
      where: { id: body.orderId },
      include: { items: { orderBy: { title: "asc" } }, statusEvents: true },
    });
    // The timeline starts with checkout; later steps come from transitionOrder().
    expect(order.statusEvents.map((e) => [e.status, e.at.getTime()])).toEqual([
      ["PENDING", order.createdAt.getTime()],
    ]);
    expect(order).toMatchObject({
      number: body.orderNumber,
      status: "PENDING",
      userId: null,
      email,
      subtotalCents: 4998,
      shippingCents: 0,
      vatCents: 327,
      totalCents: 4998,
      currency: "EUR",
      shippingMethod: "STANDARD",
      shippingAddress: address,
      stripePaymentIntentId: `pi_test_${body.orderId}`,
      cartItemsRemovedAt: null,
    });
    expect(order.cartId).not.toBeNull();
    expect(
      order.items.map((i) => [i.productId, i.unitPriceCents, i.quantity, i.vatRateBps]),
    ).toEqual([
      [books.a, 1299, 2, 700],
      [books.b, 2400, 1, 700],
    ]);
    // The cart is untouched: only the payment webhook takes the bought books out.
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect((cart.body as { itemCount: number }).itemCount).toBe(3);
  });

  it("copies each line's gift options to the order, free of charge", async () => {
    const cookie = await guestWith([[books.b, 1]]);
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: books.a, quantity: 1, gift: { message: "Für Oma" } })
      .expect(200);
    const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    expect(body.totals.subtotalCents).toBe(1299 + 2400); // no charge for wrapping
    const items = await fixture.prisma.orderItem.findMany({
      where: { orderId: body.orderId },
      select: { productId: true, isGift: true, giftMessage: true },
    });
    expect(Object.fromEntries(items.map((i) => [i.productId, [i.isGift, i.giftMessage]]))).toEqual({
      [books.a]: [true, "Für Oma"],
      [books.b]: [false, null],
    });
  });
});
