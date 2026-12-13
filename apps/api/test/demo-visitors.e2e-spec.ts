import type { Bookshelf, Cart, GiftCardWallet, OrderListResponse } from "@shelfwise/shared";
import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import { setup } from "./demo-visitors.fixture.js";

describe("demo visitors · isolation", () => {
  const fixture = setup();

  it("★ gives the form and the one-click button the same filled account, never the template", async () => {
    const template = await fixture.prisma.user.findUniqueOrThrow({
      where: { email: DEMO_ACCOUNTS.guest.email },
      select: { id: true },
    });
    for (const visitor of [await fixture.oneClick(), await fixture.withPassword()]) {
      expect(visitor.id).not.toBe(template.id);
      expect(visitor.auth.user).toMatchObject({
        email: DEMO_ACCOUNTS.guest.email,
        name: "Demo Reader",
        role: "CUSTOMER",
        demo: true,
      });
      const shelf = (await visitor.get("/account/bookshelf").expect(200)).body as Bookshelf;
      const count = (status: string) => shelf.entries.filter((e) => e.status === status).length;
      expect([count("WANT_TO_READ"), count("READING"), count("READ")]).toEqual([6, 3, 6]);
      const orders = (await visitor.get("/orders").expect(200)).body as OrderListResponse;
      expect(new Set(orders.items.map((o) => o.status))).toEqual(
        new Set(["DELIVERED", "CANCELLED", "SHIPPED", "PAID"]),
      );
      const cart = (await visitor.get("/cart").expect(200)).body as Cart;
      expect(cart.itemCount).toBe(2);
      const wallet = (await visitor.get("/gift-cards/wallet").expect(200)).body as GiftCardWallet;
      expect(wallet.storeCreditCents).toBe(5_000);
    }
  });

  it("★ keeps two visitors apart: one empties everything, the other notices nothing", async () => {
    const [a, b] = await Promise.all([fixture.oneClick(), fixture.oneClick()]);
    const snapshot = () =>
      Promise.all(
        ["/account/wishlists", "/account/bookshelf", "/cart", "/orders", "/account/addresses"].map(
          async (path) => (await b.get(path).expect(200)).body as unknown,
        ),
      );
    const before = await snapshot();
    const own = { userId: a.id };
    const lists = await fixture.prisma.wishlist.findMany({ where: own, select: { id: true } });
    expect(lists).toHaveLength(3);
    for (const { id } of lists) await a.send("delete", `/account/wishlists/${id}`);
    const address = await fixture.prisma.savedAddress.findFirstOrThrow({
      where: own,
      select: { id: true },
    });
    await a.send("delete", `/account/addresses/${address.id}`).expect(204);
    await a.send("post", "/auth/demo/reset").expect(204);
    expect(await snapshot()).toEqual(before);
  });

  it("★ answers 404 for another visitor's order, and can't delete their address", async () => {
    const [a, b] = [await fixture.oneClick(), await fixture.oneClick()];
    const order = await fixture.prisma.order.findFirstOrThrow({
      where: { userId: b.id },
      select: { number: true },
    });
    await b.get(`/orders/${order.number}`).expect(200);
    await a.get(`/orders/${order.number}`).expect(404);
    const address = await fixture.prisma.savedAddress.findFirstOrThrow({
      where: { userId: b.id },
      select: { id: true },
    });
    await a.send("delete", `/account/addresses/${address.id}`);
    expect(await fixture.prisma.savedAddress.count({ where: { userId: b.id } })).toBe(2);
  });
});
