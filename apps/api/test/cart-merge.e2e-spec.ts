import { setupCart } from "./cart.fixture.js";
import { mergeRequests } from "./cart-merge.fixture.js";

describe("guest cart merge", () => {
  const fixture = setupCart();
  const { products, userId, getCart } = fixture;
  const { guestWith, userCartWith, userLines } = mergeRequests(fixture);

  it("sums quantities, caps them by stock, skips sold-out books, deletes the guest cart", async () => {
    const { plenty, few, gone } = products;
    await userCartWith([
      [plenty, 3],
      [few, 1],
    ]);
    const { guestCartId, pair } = await guestWith([
      [plenty, 4], // 3 + 4 = 7, stock 10
      [few, 2], // 1 + 2 = 3, stock 2 → 2
      [gone, 1], // deactivated: not added
    ]);
    fixture.signedInUser = userId;
    const { cart, cartCookie } = await getCart(pair);
    expect(cartCookie).toMatch(/^sw_cart=;/); // cleared
    expect(Object.fromEntries(cart.items.map((i) => [i.product.id, i.quantity]))).toEqual({
      [plenty]: 7,
      [few]: 2,
    });
    expect(await fixture.prisma.cart.findUnique({ where: { id: guestCartId } })).toBeNull();
  });

  it("brings gift options chosen as a guest along, unless the user already chose some", async () => {
    const { plenty, few } = products;
    await userCartWith([
      [plenty, 1],
      [few, 1],
    ]);
    await fixture.prisma.cartItem.updateMany({
      where: { cart: { userId }, productId: few },
      data: { isGift: true, giftMessage: "mine" },
    });
    const { guestCartId, pair } = await guestWith([
      [plenty, 1],
      [few, 1],
    ]);
    await fixture.prisma.cartItem.updateMany({
      where: { cartId: guestCartId },
      data: { isGift: true, giftMessage: "from the guest" },
    });
    fixture.signedInUser = userId;
    const { cart } = await getCart(pair);
    expect(Object.fromEntries(cart.items.map((i) => [i.product.id, i.gift]))).toEqual({
      [plenty]: { message: "from the guest" },
      [few]: { message: "mine" },
    });
  });

  it("adds books only the guest had, capped by stock", async () => {
    const { plenty, few } = products;
    await userCartWith([]);
    const { pair } = await guestWith([
      [plenty, 2],
      [few, 5],
    ]);
    fixture.signedInUser = userId;
    await getCart(pair);
    expect(await userLines()).toEqual({ [plenty]: 2, [few]: 2 });
  });
});
