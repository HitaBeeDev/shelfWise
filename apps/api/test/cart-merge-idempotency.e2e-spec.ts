import { GuestCartMerger } from "../src/modules/cart/guest-cart-merge.service.js";
import { verifyGuestCookie } from "../src/modules/cart/guest-cookie.js";
import { setupCart } from "./cart.fixture.js";
import { mergeRequests } from "./cart-merge.fixture.js";

describe("concurrent and forged cart merges", () => {
  const fixture = setupCart();
  const { products, secret, userId, getCart } = fixture;
  const { guestWith, userCartWith, userLines } = mergeRequests(fixture);

  it("merges once: the same cookie again, or twice at the same moment, adds nothing more", async () => {
    const { plenty } = products;
    await userCartWith([[plenty, 1]]);
    const { pair } = await guestWith([[plenty, 2]]);
    const token = verifyGuestCookie(decodeURIComponent(pair.split("=")[1]!), secret)!;
    const carts = fixture.app.get(GuestCartMerger);
    const merged = await Promise.all([carts.merge(userId, token), carts.merge(userId, token)]);
    expect(merged.filter(Boolean)).toHaveLength(1);
    fixture.signedInUser = userId;
    await getCart(pair); // a stale cookie after the merge
    expect(await userLines()).toEqual({ [plenty]: 3 });
  });

  it("never merges a forged cookie, but still clears it", async () => {
    const { plenty } = products;
    await userCartWith([]);
    const { guestCartId, pair } = await guestWith([[plenty, 2]]);
    const [name, value] = pair.split("=");
    const [token] = decodeURIComponent(value!).split(".");
    fixture.signedInUser = userId;
    const { cartCookie } = await getCart(`${name}=${token}.${"A".repeat(43)}`);
    expect(cartCookie).toMatch(/^sw_cart=;/);
    expect(await userLines()).toEqual({});
    expect(await fixture.prisma.cart.findUnique({ where: { id: guestCartId } })).not.toBeNull();
  });
});
