import { authorizationMismatch } from "./authorization.js";

const order = {
  status: "PENDING",
  totalCents: 2993,
  currency: "EUR",
  stripePaymentIntentId: "pi_1",
};
const intent = { id: "pi_1", status: "requires_capture", currency: "eur", amountCapturable: 2993 };

describe("authorizationMismatch", () => {
  it("accepts the order's own PaymentIntent, authorised for the full total in EUR", () => {
    expect(authorizationMismatch(order, intent)).toBeNull();
  });

  it("refuses another PaymentIntent, a partial or larger amount, another currency, no authorisation", () => {
    for (const bad of [
      { ...intent, id: "pi_other" },
      { ...intent, amountCapturable: 2992 },
      { ...intent, amountCapturable: 2994 },
      { ...intent, currency: "usd" },
      { ...intent, status: "requires_payment_method" },
    ]) {
      expect(authorizationMismatch(order, bad), JSON.stringify(bad)).not.toBeNull();
    }
    expect(authorizationMismatch({ ...order, stripePaymentIntentId: null }, intent)).not.toBeNull();
  });
});
