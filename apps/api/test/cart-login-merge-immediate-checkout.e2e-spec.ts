import { setup } from "./cart-login-merge.fixture.js";

describe("guest cart → login → merge (real auth) · immediate checkout", () => {
  const fixture = setup();
  const { newDevice } = fixture;
  const { books, api, email } = fixture;

  it("checkout right after login uses the merged cart (the merge doesn't wait for a cart page)", async () => {
    const browser = newDevice();
    await browser.add(books.plenty, 1);
    await browser.register("checkout");
    // No cart request in between: straight to checkout with both credentials.
    const res = await api()
      .post("/api/v1/checkout")
      .set("Cookie", browser.guestCookie!)
      .set("Authorization", `Bearer ${browser.accessToken}`)
      .send({
        email: email("checkout"),
        shippingMethod: "STANDARD",
        shippingAddress: {
          fullName: "Erika Mustermann",
          line1: "Musterstraße 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
      });
    // Stripe isn't configured in tests (503) or answers (201): either way, not "empty cart".
    expect([201, 502, 503]).toContain(res.status);
    expect(JSON.stringify(res.body)).not.toMatch(/cart is empty/i);
    const user = await fixture.prisma.user.findUniqueOrThrow({
      where: { email: email("checkout") },
    });
    const cart = await fixture.prisma.cart.findUniqueOrThrow({
      where: { userId: user.id },
      include: { items: true },
    });
    expect(cart.items.map((i) => [i.productId, i.quantity])).toEqual([[books.plenty, 1]]);
  });
});
