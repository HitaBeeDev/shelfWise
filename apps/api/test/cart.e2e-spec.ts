import { CartStore } from "../src/modules/cart/cart-store.service.js";
import { hashGuestToken, verifyGuestCookie } from "../src/modules/cart/guest-cookie.js";
import { setupCart } from "./cart.fixture.js";

describe("guest and customer cart ownership", () => {
  const fixture = setupCart();
  const { products, secret, userId, getCart } = fixture;

  it("gives a new guest an empty cart and a signed, httpOnly, API-scoped cookie", async () => {
    const { cart, cartCookie, pair } = await getCart();
    expect(cart).toMatchObject({ items: [], itemCount: 0, subtotalCents: 0 });
    expect(cartCookie).toMatch(/HttpOnly/i);
    expect(cartCookie).toMatch(/SameSite=Lax/i);
    expect(cartCookie).toMatch(/Path=\/api\/v1/);
    expect(cartCookie).toMatch(/Max-Age=2592000/);
    // Only the token's hash is stored, never the token or the cookie.
    const token = verifyGuestCookie(decodeURIComponent(pair!.split("=")[1]!), secret);
    expect(token).not.toBeNull();
    const row = await fixture.prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
    expect(row).toMatchObject({ userId: null, guestTokenHash: hashGuestToken(token!) });
  });

  it("finds the same guest cart again from the cookie, and renews the cookie", async () => {
    const first = await getCart();
    const again = await getCart(first.pair);
    expect(again.cart.id).toBe(first.cart.id);
    expect(again.pair).toBe(first.pair);
  });

  it("refuses an edited or forged cookie and starts a new cart instead", async () => {
    const first = await getCart();
    const [name, value] = first.pair!.split("=");
    const [token] = decodeURIComponent(value!).split(".");
    for (const forged of [
      `${name}=${token}.${"A".repeat(43)}`,
      `${name}=${token}`,
      `${name}=junk`,
    ]) {
      const next = await getCart(forged);
      expect(next.cart.id).not.toBe(first.cart.id);
      expect(next.pair).not.toBe(first.pair);
    }
  });

  it("prices from the database on every read and flags what changed", async () => {
    const { cart, pair } = await getCart();
    await fixture.prisma.cartItem.createMany({
      data: [
        { cartId: cart.id, productId: products.plenty, quantity: 2 },
        { cartId: cart.id, productId: products.few, quantity: 5 }, // only 2 left
        { cartId: cart.id, productId: products.gone, quantity: 1 }, // deactivated
      ],
    });
    await fixture.prisma.product.update({
      where: { id: products.plenty },
      data: { priceCents: 1499 },
    });
    const { cart: read } = await getCart(pair);
    expect(read.items.map((i) => [i.product.id, i.quantity, i.notice, i.lineTotalCents])).toEqual([
      [products.plenty, 2, null, 2 * 1499],
      [products.few, 2, "QUANTITY_REDUCED", 2 * 1299],
      [products.gone, 1, "OUT_OF_STOCK", 0],
    ]);
    expect(read.itemCount).toBe(4);
    expect(read.subtotalCents).toBe(2 * 1499 + 2 * 1299);
    // The lowered quantity is stored: the cart in the database stays true.
    const few = await fixture.prisma.cartItem.findFirstOrThrow({
      where: { cartId: cart.id, productId: products.few },
    });
    expect(few.quantity).toBe(2);
  });

  it("uses a signed-in user's own cart on any device, and clears the guest cookie", async () => {
    const guest = await getCart();
    fixture.signedInUser = userId;
    const mine = await getCart(guest.pair);
    expect(mine.cart.id).not.toBe(guest.cart.id);
    expect(mine.cartCookie).toMatch(/^sw_cart=;.*Expires=Thu, 01 Jan 1970/); // cleared
    const otherDevice = await getCart();
    expect(otherDevice.cartCookie).toBeUndefined(); // no guest cookie for a user
    expect(otherDevice.cart.id).toBe(mine.cart.id);
    const row = await fixture.prisma.cart.findUniqueOrThrow({ where: { id: mine.cart.id } });
    expect(row).toMatchObject({ userId, guestTokenHash: null });
  });

  it("creates exactly one cart when a user's first requests arrive together", async () => {
    await fixture.prisma.cart.deleteMany({ where: { userId } });
    const carts = fixture.app.get(CartStore);
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => carts.resolve({ kind: "user", userId })),
    );
    const ids = results.flatMap((r) => (r.status === "fulfilled" ? [r.value.cart.id] : []));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(1);
    expect(await fixture.prisma.cart.count({ where: { userId } })).toBe(1);
  });
});
