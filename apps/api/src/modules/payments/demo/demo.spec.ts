import { authorizationMismatch, captureMismatch } from "../authorization.js";
import {
  authorizedEvent,
  capturedEvent,
  demoPaymentIntentId,
  failedEvent,
  refundedEvent,
} from "./demo-events.js";

const orderId = "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
const facts = {
  paymentIntentId: demoPaymentIntentId(orderId),
  orderId,
  amountCents: 1993,
  method: "paypal",
};

describe("demo events", () => {
  it("★ pass the webhook handlers' own checks (amount due, currency, intent)", () => {
    const order = {
      status: "PENDING",
      totalCents: 2993,
      giftCardCents: 1000,
      currency: "EUR",
      stripePaymentIntentId: facts.paymentIntentId,
    };
    const authorized = authorizedEvent(facts).data.object as unknown as {
      id: string;
      status: string;
      currency: string;
      amount_capturable: number;
    };
    expect(
      authorizationMismatch(order, {
        id: authorized.id,
        status: authorized.status,
        currency: authorized.currency,
        amountCapturable: authorized.amount_capturable,
      }),
    ).toBeNull();
    const captured = capturedEvent(facts).data.object as unknown as {
      id: string;
      status: string;
      currency: string;
      amount_received: number;
    };
    expect(
      captureMismatch(order, {
        id: captured.id,
        status: captured.status,
        currency: captured.currency,
        amountReceived: captured.amount_received,
      }),
    ).toBeNull();
    // The full total (ignoring the gift card) would be a mismatch: never charged twice.
    expect(
      authorizationMismatch(order, {
        id: facts.paymentIntentId,
        status: "requires_capture",
        currency: "eur",
        amountCapturable: 2993,
      }),
    ).not.toBeNull();
  });

  it("have one id per fact (a repeat is a duplicate), a new one per failure", () => {
    expect(authorizedEvent(facts).id).toBe(authorizedEvent(facts).id);
    expect(capturedEvent(facts).id).not.toBe(authorizedEvent(facts).id);
    expect(failedEvent(facts, "card_declined", "x").id).not.toBe(
      failedEvent(facts, "card_declined", "x").id,
    );
    expect(authorizedEvent(facts).type).toBe("payment_intent.amount_capturable_updated");
    expect(refundedEvent(facts).type).toBe("charge.refunded");
    expect(refundedEvent(facts).data.object).toMatchObject({
      payment_intent: facts.paymentIntentId,
      amount_refunded: 1993,
      refunded: true,
    });
  });
});
