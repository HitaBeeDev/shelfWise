import { cartSchema } from "@shelfwise/shared";

import { setup } from "./cart-saved.fixture.js";

describe("cart: save for later, move to wishlist (database) · line state", () => {
  const fixture = setup();
  const { guestWith, a, b, patch, cart, api, userId } = fixture;

  it("★ a saved book leaves the cart's count and total, keeps its gift, and comes back", async () => {
    const cookie = await guestWith([
      [a, 2],
      [b, 1],
    ]);
    await patch(200, a, { gift: { message: "For you" } }, cookie);
    const saved = cartSchema.parse((await patch(200, a, { savedForLater: true }, cookie)).body);
    expect(saved).toMatchObject({ itemCount: 1, subtotalCents: 1000 });
    expect(saved.items.map((i) => i.product.id)).toEqual([b]);
    expect(saved.saved).toHaveLength(1);
    expect(saved.saved[0]!.product.id).toBe(a);
    expect(saved.saved[0]).toMatchObject({
      quantity: 2,
      available: true,
      previousUnitPriceCents: null,
      gift: { message: "For you" },
    });

    // The quantity of a saved line isn't changed in place.
    await patch(400, a, { quantity: 3 }, cookie);

    // A price change while it waits is reported; back in the cart at today's price.
    await fixture.prisma.product.update({ where: { id: a }, data: { priceCents: 1200, stock: 1 } });
    expect((await cart(cookie)).saved[0]).toMatchObject({
      unitPriceCents: 1200,
      previousUnitPriceCents: 1000,
      quantity: 1,
    });
    const back = cartSchema.parse((await patch(200, a, { savedForLater: false }, cookie)).body);
    expect(back.saved).toEqual([]);
    expect(back.items.find((i) => i.product.id === a)).toMatchObject({
      quantity: 1,
      notice: null,
      gift: { message: "For you" },
    });
  });

  it("sold out stays saved; adding a saved book again moves it back with the quantity asked", async () => {
    const cookie = await guestWith([[a, 3]]);
    await patch(200, a, { savedForLater: true }, cookie);
    await fixture.prisma.product.update({ where: { id: a }, data: { stock: 0 } });
    expect((await cart(cookie)).saved[0]).toMatchObject({ available: false });
    await patch(409, a, { savedForLater: false }, cookie);
    await fixture.prisma.product.update({ where: { id: a }, data: { stock: 5 } });

    const added = cartSchema.parse(
      (
        await api()
          .post("/api/v1/cart/items")
          .set("Cookie", cookie)
          .send({ productId: a, quantity: 1 })
          .expect(200)
      ).body,
    );
    expect(added).toMatchObject({ itemCount: 1, saved: [] });
  });

  it("★ merge on sign-in: guest's saved books join, a guest cart line takes back a saved one", async () => {
    // The user saved b earlier.
    fixture.signedIn = userId;
    await api().post("/api/v1/cart/items").send({ productId: b, quantity: 1 }).expect(200);
    await patch(200, b, { savedForLater: true });
    fixture.signedIn = null;

    const cookie = await guestWith([
      [a, 1],
      [b, 2],
    ]);
    await patch(200, a, { savedForLater: true }, cookie);
    fixture.signedIn = userId;
    const merged = await cart(cookie);
    expect(merged.items.map((i) => [i.product.id, i.quantity])).toEqual([[b, 2]]);
    expect(merged.saved.map((i) => i.product.id)).toEqual([a]);
    await fixture.prisma.cart.deleteMany({ where: { userId } });
  });
});
