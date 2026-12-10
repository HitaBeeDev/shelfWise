import { randomUUID } from "node:crypto";

import { PurchasedItems } from "../src/modules/cart/purchased-items.service.js";
import { setup } from "./cart-saved.fixture.js";
import { testOrderNumber } from "./setup/order-number.js";

describe("cart: save for later, move to wishlist (database) · checkout", () => {
  const fixture = setup();
  const { guestWith, a, b, patch, email, api, cart } = fixture;

  it("saved books aren't checked out, and a payment doesn't take them out", async () => {
    const cookie = await guestWith([
      [a, 1],
      [b, 1],
    ]);
    await patch(200, a, { savedForLater: true }, cookie);
    await patch(200, b, { savedForLater: true }, cookie);
    const input = {
      email,
      shippingAddress: {
        fullName: "Erika Mustermann",
        line1: "Musterstraße 1",
        postalCode: "10115",
        city: "Berlin",
        country: "DE",
      },
      shippingMethod: "STANDARD",
    };
    await api().post("/api/v1/checkout").set("Cookie", cookie).send(input).expect(400);

    // An order for b paid from this cart: the saved b stays.
    const cartId = (await cart(cookie)).id;
    const id = randomUUID();
    await fixture.prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        cartId,
        status: "PAID",
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: input.shippingAddress,
        items: {
          create: {
            productId: b,
            quantity: 1,
            unitPriceCents: 1000,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000000",
            vatRateBps: 700,
          },
        },
      },
    });
    expect(await fixture.app.get(PurchasedItems).remove(id)).toEqual({ lowered: 0, removed: 0 });
    expect((await cart(cookie)).saved).toHaveLength(2);
  });
});
