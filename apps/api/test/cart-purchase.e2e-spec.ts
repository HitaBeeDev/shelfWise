import { PurchasedItems } from "../src/modules/cart/purchased-items.service.js";
import { setupCart } from "./cart.fixture.js";
import { purchaseFixtures } from "./cart-purchase.fixture.js";

describe("removing purchased cart lines", () => {
  const orderIds: string[] = [];
  const fixture = setupCart(async (prisma) => {
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  });
  const { products, userId, getCart } = fixture;
  const { orderFrom, quantities, cartWith } = purchaseFixtures(fixture, orderIds);

  it("takes out the bought books and keeps what another tab added while paying", async () => {
    const { plenty, few, gone } = products;
    const cartId = await cartWith([
      [plenty, 2],
      [few, 1],
    ]);
    const orderId = await orderFrom(cartId, [[plenty, 2]]);
    // Meanwhile, in another tab: one more book, one more copy of another.
    await fixture.prisma.cartItem.create({ data: { cartId, productId: gone, quantity: 1 } });
    await fixture.prisma.cartItem.updateMany({
      where: { cartId, productId: few },
      data: { quantity: 2 },
    });
    expect(await fixture.app.get(PurchasedItems).remove(orderId)).toEqual({
      lowered: 0,
      removed: 1,
    });
    expect(await quantities(cartId)).toEqual({ [few]: 2, [gone]: 1 });
  });

  it("keeps extra copies added on top of what was ordered", async () => {
    const cartId = await cartWith([[products.plenty, 5]]);
    const orderId = await orderFrom(cartId, [[products.plenty, 2]]);
    await fixture.app.get(PurchasedItems).remove(orderId);
    expect(await quantities(cartId)).toEqual({ [products.plenty]: 3 });
  });

  it("removes once, even when the payment webhook arrives twice at the same moment", async () => {
    const cartId = await cartWith([[products.plenty, 4]]);
    const orderId = await orderFrom(cartId, [[products.plenty, 2]]);
    const carts = fixture.app.get(PurchasedItems);
    const results = await Promise.all([carts.remove(orderId), carts.remove(orderId)]);
    expect(results.filter((r) => r !== null)).toHaveLength(1);
    expect(await carts.remove(orderId)).toBeNull(); // and again, later
    expect(await quantities(cartId)).toEqual({ [products.plenty]: 2 });
    const order = await fixture.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.cartItemsRemovedAt).not.toBeNull();
  });

  it("follows a guest who signs in before the payment is confirmed", async () => {
    await fixture.prisma.cart.deleteMany({ where: { userId } });
    const { cart, pair } = await getCart();
    await fixture.prisma.cartItem.createMany({
      data: [
        { cartId: cart.id, productId: products.plenty, quantity: 2 },
        { cartId: cart.id, productId: products.few, quantity: 1 },
      ],
    });
    const orderId = await orderFrom(cart.id, [[products.plenty, 2]]);
    fixture.signedInUser = userId; // signs in: the guest cart merges into the user's and is deleted
    const merged = await getCart(pair);
    expect(merged.cart.items).toHaveLength(2);
    await fixture.app.get(PurchasedItems).remove(orderId);
    expect(await quantities(merged.cart.id)).toEqual({ [products.few]: 1 });
  });

  it("does nothing, once, when the cart is gone", async () => {
    const cartId = await cartWith([[products.plenty, 1]]);
    const orderId = await orderFrom(cartId, [[products.plenty, 1]]);
    await fixture.prisma.cart.delete({ where: { id: cartId } });
    expect(await fixture.app.get(PurchasedItems).remove(orderId)).toBeNull();
    const order = await fixture.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order).toMatchObject({ cartId: null });
    expect(order.cartItemsRemovedAt).not.toBeNull();
  });
});
