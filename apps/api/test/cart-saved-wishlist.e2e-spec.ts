import { randomUUID } from "node:crypto";

import { cartSchema, wishlistsSchema } from "@shelfwise/shared";

import { setup } from "./cart-saved.fixture.js";

describe("cart: save for later, move to wishlist (database) · wishlist", () => {
  const fixture = setup();
  const { guestWith, a, api, lineId, userId, c, patch } = fixture;

  it("★ move to wishlist: signed-in only; works from the cart and from saved", async () => {
    const guest = await guestWith([[a, 1]]);
    await api()
      .post(`/api/v1/cart/items/${await lineId(a, guest)}/move-to-wishlist`)
      .set("Cookie", guest)
      .expect(401);

    fixture.signedIn = userId;
    await api().post("/api/v1/cart/items").send({ productId: a, quantity: 1 }).expect(200);
    await api().post("/api/v1/cart/items").send({ productId: c, quantity: 1 }).expect(200);
    await patch(200, c, { savedForLater: true });
    let after = cartSchema.parse(
      (
        await api()
          .post(`/api/v1/cart/items/${await lineId(a)}/move-to-wishlist`)
          .expect(200)
      ).body,
    );
    expect(after.items).toEqual([]);
    after = cartSchema.parse(
      (
        await api()
          .post(`/api/v1/cart/items/${await lineId(c)}/move-to-wishlist`)
          .expect(200)
      ).body,
    );
    expect(after.saved).toEqual([]);
    await api().post(`/api/v1/cart/items/${randomUUID()}/move-to-wishlist`).expect(404);
    const { lists } = wishlistsSchema.parse(
      (await api().get("/api/v1/account/wishlists").expect(200)).body,
    );
    expect(lists[0]!.items.map((i) => i.productId).sort()).toEqual([a, c].sort());
    await fixture.prisma.wishlist.deleteMany({ where: { userId } });
    await fixture.prisma.cart.deleteMany({ where: { userId } });
  });
});
