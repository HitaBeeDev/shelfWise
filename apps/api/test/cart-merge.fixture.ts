import type { CartFixture } from "./cart.fixture.js";

export function mergeRequests(fixture: CartFixture) {
  const { products, userId, getCart } = fixture;

  /** A guest cart with these lines, and its cookie. */
  const guestWith = async (lines: [string, number][]) => {
    fixture.signedInUser = null;
    const { cart, pair } = await getCart();
    await fixture.prisma.cartItem.createMany({
      data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
    });
    return { guestCartId: cart.id, pair: pair! };
  };
  const userCartWith = async (lines: [string, number][]) => {
    await fixture.prisma.cart.deleteMany({ where: { userId } });
    const cart = await fixture.prisma.cart.create({ data: { userId }, select: { id: true } });
    await fixture.prisma.cartItem.createMany({
      data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
    });
  };
  const userLines = async () =>
    Object.fromEntries(
      (
        await fixture.prisma.cartItem.findMany({
          where: { cart: { userId } },
          select: { productId: true, quantity: true },
        })
      ).map((l) => [l.productId, l.quantity]),
    );

  beforeEach(async () => {
    await fixture.prisma.product.update({
      where: { id: products.plenty },
      data: { stock: 10, priceCents: 1299 },
    });
    await fixture.prisma.product.update({ where: { id: products.few }, data: { stock: 2 } });
  });

  return { guestWith, userCartWith, userLines };
}
