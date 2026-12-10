import { cartSchema } from "@shelfwise/shared";

import { setupCart } from "./cart.fixture.js";
import { cartLineRequests } from "./cart-line-requests.fixture.js";

describe("cart gift options", () => {
  const fixture = setupCart();
  const { products } = fixture;
  const { api, guest, lineOf } = cartLineRequests(fixture);

  it("★ gift options: set when adding, kept when added again without, changed or dropped by PATCH", async () => {
    const g = await guest();
    const wrapped = cartSchema.parse(
      (
        await g
          .add(products.plenty, 1, { gift: { message: "  Happy birthday!\nLove, Ada  " } })
          .expect(200)
      ).body,
    );
    const line = lineOf(wrapped, products.plenty);
    expect(line.gift).toEqual({ message: "Happy birthday!\nLove, Ada" }); // trimmed
    expect(wrapped.subtotalCents).toBe(1299); // wrapping is free
    // Added again from a card's quick-add (no gift field): the options stay.
    const again = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
    expect(lineOf(again, products.plenty)).toMatchObject({ quantity: 2, gift: line.gift });
    // A blank message is wrapped, no card.
    const blank = cartSchema.parse(
      (
        await api()
          .patch(`/api/v1/cart/items/${line.id}`)
          .set("Cookie", g.pair)
          .send({ gift: { message: "   " } })
          .expect(200)
      ).body,
    );
    expect(lineOf(blank, products.plenty)).toMatchObject({
      quantity: 2,
      gift: { message: null },
    });
    const dropped = cartSchema.parse(
      (
        await api()
          .patch(`/api/v1/cart/items/${line.id}`)
          .set("Cookie", g.pair)
          .send({ gift: null })
          .expect(200)
      ).body,
    );
    expect(lineOf(dropped, products.plenty).gift).toBeNull();
    // Validation: too long, control characters, an empty PATCH.
    await g.add(products.plenty, 1, { gift: { message: "x".repeat(301) } }).expect(400);
    await g.add(products.plenty, 1, { gift: { message: "bell\u0007" } }).expect(400);
    await api().patch(`/api/v1/cart/items/${line.id}`).set("Cookie", g.pair).send({}).expect(400);
  });

  it("the database refuses a gift message without a gift or over 300 characters", async () => {
    const g = await guest();
    const cart = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
    const id = lineOf(cart, products.plenty).id;
    await expect(
      fixture.prisma.cartItem.update({ where: { id }, data: { giftMessage: "hi" } }),
    ).rejects.toThrow(/cart_items_gift_message_check/);
    await expect(
      fixture.prisma.cartItem.update({
        where: { id },
        data: { isGift: true, giftMessage: "x".repeat(301) },
      }),
    ).rejects.toThrow(/cart_items_gift_message_check/);
  });
});
