import {
  checkoutQuoteSchema,
  checkoutResponseSchema,
  giftCardWalletSchema,
  orderSchema,
  savedPaymentMethodsSchema,
} from "@shelfwise/shared";

import { setup } from "./demo-payments.fixture.js";

describe("demo payments, gift cards, promo codes, invoices (database) · wallet and saved methods", () => {
  const fixture = setup();
  const { buyGiftCard, api, cartWith, checkout, confirm, card, userId } = fixture;

  it("★ store credit and saved payment methods for a signed-in reader", async () => {
    fixture.signedIn = true;
    const code = await buyGiftCard(500);
    const wallet = giftCardWalletSchema.parse(
      (await api().post("/api/v1/gift-cards/wallet").send({ code }).expect(200)).body,
    );
    expect(wallet.storeCreditCents).toBe(500);

    await cartWith(1);
    const quote = checkoutQuoteSchema.parse(
      (
        await api()
          .post("/api/v1/checkout/quote")
          .send({ shippingMethod: "STANDARD", useStoreCredit: true })
          .expect(200)
      ).body,
    );
    expect(quote.giftCards).toEqual([
      { last4: code.slice(-4), amountCents: 500, remainingCents: 0, source: "store_credit" },
    ]);
    expect(quote.amountDueCents).toBe(1495);

    const order = checkoutResponseSchema.parse((await checkout("", { useStoreCredit: true })).body);
    const saved = await confirm(order.clientSecret, { ...card("5555 5555 5555 4444"), save: true });
    expect(saved.body).toMatchObject({ status: "succeeded", paymentLabel: "Mastercard •••• 4444" });
    const methods = savedPaymentMethodsSchema.parse(
      (await api().get("/api/v1/payments/methods").expect(200)).body,
    ).methods;
    expect(methods).toMatchObject([{ type: "card", brand: "Mastercard", last4: "4444" }]);
    const row = await fixture.prisma.savedPaymentMethod.findFirstOrThrow({ where: { userId } });
    expect(JSON.stringify(row)).not.toContain("5555555555554444"); // never the number

    // The next order pays with it; then it's removed.
    await cartWith(1);
    const next = checkoutResponseSchema.parse((await checkout("")).body);
    const withSaved = await confirm(next.clientSecret, {
      method: "saved",
      savedMethodId: methods[0]!.id,
    });
    expect(withSaved.body).toMatchObject({ status: "succeeded" });
    const full = orderSchema.parse(
      (await api().get(`/api/v1/orders/${next.orderNumber}`).expect(200)).body,
    );
    expect(full.payment).toEqual({ method: "card", label: "Mastercard •••• 4444" });

    await api().delete(`/api/v1/payments/methods/${methods[0]!.id}`).expect(204);
    await api().delete(`/api/v1/payments/methods/${methods[0]!.id}`).expect(204); // idempotent
    expect((await api().get("/api/v1/payments/methods").expect(200)).body).toEqual({ methods: [] });
  });
});
