import { cartSchema } from "@shelfwise/shared";

import { setup } from "./cart-login-merge.fixture.js";

describe("guest cart → login → merge (real auth) · guest cart on authentication", () => {
  const fixture = setup();
  const { newDevice } = fixture;
  const { books, api } = fixture;

  it("★ a guest's books join the account's cart on login: summed, capped by stock, everywhere", async () => {
    const { plenty, few, other } = books;
    // Device B: the account already has books in its cart.
    const laptop = newDevice();
    await laptop.signIn("sum");
    await laptop.add(plenty, 3);
    await laptop.add(few, 1);

    // Device A: shopping as a guest, then signing in.
    const phone = newDevice();
    await phone.add(plenty, 4); // 3 + 4 = 7 (stock 10)
    await phone.add(few, 2); // 1 + 2 = 3 → capped at the stock, 2
    await phone.add(other, 1); // only the guest had it
    expect(phone.guestCookie).toBeDefined();
    await phone.signIn("sum");

    // What the website does after a sign-in: read the cart again.
    expect(await phone.cartLines()).toEqual({ [plenty]: 7, [few]: 2, [other]: 1 });
    expect(phone.guestCookie).toBeUndefined(); // the API cleared it
    // The same account on the other device sees the merged cart.
    expect(await laptop.cartLines()).toEqual({ [plenty]: 7, [few]: 2, [other]: 1 });
    // The guest cart is gone.
    expect(
      await fixture.prisma.cart.count({
        where: { userId: null, items: { some: { productId: other } } },
      }),
    ).toBe(0);
  });

  it("★ a guest who signs in to an account without a cart keeps their cart", async () => {
    const browser = newDevice();
    await browser.add(books.plenty, 2);
    await browser.signIn("new");
    expect(await browser.cartLines()).toEqual({ [books.plenty]: 2 });
    expect(browser.guestCookie).toBeUndefined();
  });

  it("merges once: signing out keeps the account's cart, and the old guest cookie adds nothing", async () => {
    const browser = newDevice();
    await browser.add(books.other, 1);
    const staleCookie = browser.guestCookie!;
    await browser.signIn("once");
    expect(await browser.cartLines()).toEqual({ [books.other]: 1 });

    // A copy of the old cookie (another tab, a restored session) meets the account again.
    const otherTab = newDevice();
    await otherTab.signIn("once");
    const res = await api()
      .get("/api/v1/cart")
      .set("Cookie", staleCookie)
      .set("Authorization", `Bearer ${otherTab.accessToken}`)
      .expect(200);
    expect(cartSchema.parse(res.body).items.map((i) => [i.product.id, i.quantity])).toEqual([
      [books.other, 1],
    ]);

    // Signed out (no token), the browser is a guest again with an empty cart.
    browser.accessToken = undefined;
    expect(await browser.cartLines()).toEqual({});
  });
});
