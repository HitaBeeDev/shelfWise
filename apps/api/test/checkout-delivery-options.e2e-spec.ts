import { checkoutResponseSchema } from "@shelfwise/shared";

import { setup } from "./checkout.fixture.js";

describe("POST /checkout (database) · delivery options", () => {
  const fixture = setup();
  const { checkout, guestWith, books, input, address, gateway } = fixture;

  it("★ delivers to a Packstation (demo): the address follows the point; notes only at home", async () => {
    // No Postnummer: the demo doesn't ask for one.
    const point = { type: "PACKSTATION", number: "123" };
    const res = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      // Whatever street the client sends, the address comes from the point.
      shippingAddress: { ...address, line1: "Somewhere 1" },
      deliveryPoint: point,
      deliveryNote: "Ring twice",
    }).expect(201);
    const order = await fixture.prisma.order.findUniqueOrThrow({
      where: { id: checkoutResponseSchema.parse(res.body).orderId },
    });
    expect(order).toMatchObject({
      deliveryPoint: point,
      deliveryNote: null,
      shippingAddress: {
        fullName: address.fullName,
        line1: "Packstation 123",
        postalCode: address.postalCode,
        city: address.city,
        country: "DE",
      },
    });

    const home = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      deliveryNote: "  Leave it with the neighbour at no. 5  ",
    }).expect(201);
    expect(
      (
        await fixture.prisma.order.findUniqueOrThrow({
          where: { id: checkoutResponseSchema.parse(home.body).orderId },
        })
      ).deliveryNote,
    ).toBe("Leave it with the neighbour at no. 5");

    const cookie = await guestWith([[books.a, 1]]);
    await checkout(cookie, { ...input, deliveryPoint: point, shippingMethod: "EXPRESS" }).expect(
      400,
    );
    await checkout(cookie, {
      ...input,
      shippingAddress: { ...address, country: "AT" },
      deliveryPoint: point,
    }).expect(400);
    await checkout(cookie, { ...input, deliveryPoint: { ...point, number: "12" } }).expect(400);
    await checkout(cookie, { ...input, deliveryNote: "x".repeat(201) }).expect(400);
  });

  it("validates the address and shipping method", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    await checkout(cookie, { ...input, shippingAddress: { ...address, country: "FR" } }).expect(
      400,
    );
    await checkout(cookie, { ...input, shippingMethod: "DRONE" }).expect(400);
    await checkout(cookie, { ...input, email: "not-an-email" }).expect(400);
    expect(gateway.calls).toEqual([]);
  });
});
