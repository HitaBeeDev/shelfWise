import { GuestCartRetentionService } from "../src/modules/cart/guest-cart-retention.service.js";
import { setupCart } from "./cart.fixture.js";

describe("guest cart retention", () => {
  const fixture = setupCart();
  const { products, userId, getCart } = fixture;

  const DAY = 24 * 60 * 60 * 1000;
  const age = (id: string, days: number) =>
    fixture.prisma.cart.update({
      where: { id },
      data: { updatedAt: new Date(Date.now() - days * DAY) },
      select: { id: true },
    });

  it("deletes guest carts unused for 30 days, keeps newer ones and users' carts", async () => {
    const old = (await getCart()).cart.id;
    const recent = (await getCart()).cart.id;
    await fixture.prisma.cartItem.create({ data: { cartId: old, productId: products.plenty } });
    await fixture.prisma.cart.deleteMany({ where: { userId } });
    const user = await fixture.prisma.cart.create({ data: { userId }, select: { id: true } });
    await age(old, 31);
    await age(recent, 29);
    await age(user.id, 400);
    await fixture.app.get(GuestCartRetentionService).purge();
    expect(await fixture.prisma.cart.findUnique({ where: { id: old } })).toBeNull();
    expect(await fixture.prisma.cartItem.count({ where: { cartId: old } })).toBe(0);
    expect(await fixture.prisma.cart.findUnique({ where: { id: recent } })).not.toBeNull();
    expect(await fixture.prisma.cart.findUnique({ where: { id: user.id } })).not.toBeNull();
  });

  it("counts reading a guest cart as use, so a cart that is only looked at survives", async () => {
    const { cart, pair } = await getCart();
    await age(cart.id, 29);
    await getCart(pair);
    const { updatedAt } = await fixture.prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
    expect(Date.now() - updatedAt.getTime()).toBeLessThan(60_000);
  });

  it("starts a fresh cart and cookie once the old one was deleted", async () => {
    const { cart, pair } = await getCart();
    await age(cart.id, 31);
    await fixture.app.get(GuestCartRetentionService).purge();
    const next = await getCart(pair);
    expect(next.cart.id).not.toBe(cart.id);
    expect(next.cart.items).toEqual([]);
    expect(next.pair).not.toBe(pair);
  });
});
