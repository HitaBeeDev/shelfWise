import { checkoutQuoteSchema, checkoutResponseSchema } from "@shelfwise/shared";

import { setup } from "./demo-payments.fixture.js";

describe("demo payments, gift cards, promo codes, invoices (database) · shipping promos", () => {
  const { cartWith, api, checkout } = setup();

  it("★ promo codes reach the shipping only, with a clear message when they don't apply", async () => {
    const cookie = await cartWith(1); // €16: standard shipping €3.95
    const quote = (body: object) =>
      api().post("/api/v1/checkout/quote").set("Cookie", cookie).send(body).expect(200);

    const free = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "STANDARD", promoCode: " versandfrei " })).body,
    );
    expect(free.promo).toMatchObject({ code: "VERSANDFREI", shippingDiscountCents: 395 });
    expect(free.totals).toMatchObject({
      subtotalCents: 1600,
      shippingCents: 395,
      totalCents: 1600,
    });

    const wrong = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "EXPRESS", promoCode: "VERSANDFREI" })).body,
    );
    expect(wrong.promo).toBeNull();
    expect(wrong.promoError?.message).toContain("standard shipping only");
    const expired = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "STANDARD", promoCode: "SOMMER2026" })).body,
    );
    expect(expired.promoError?.message).toContain("expired");

    // A code that doesn't apply stops the order instead of charging more than shown.
    await checkout(cookie, { shippingMethod: "EXPRESS", promoCode: "VERSANDFREI" }, 409);
    const order = checkoutResponseSchema.parse(
      (await checkout(cookie, { shippingMethod: "EXPRESS", promoCode: "EXPRESS50" })).body,
    );
    expect(order.totals).toMatchObject({
      subtotalCents: 1600, // the book's fixed price, untouched
      shippingCents: 795,
      shippingDiscountCents: 398,
      totalCents: 1997,
    });
  });
});
