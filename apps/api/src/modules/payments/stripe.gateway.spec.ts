import Stripe from "stripe";

import type { AppConfig } from "../../config/config.module.js";
import { PaymentsNotConfiguredException } from "./payment-gateway.js";
import { paymentIntentIdempotencyKey, StripeGateway } from "./stripe.gateway.js";

const request = { orderId: "order-1", amountCents: 2993, email: "a@example.test" };
const gateway = (key?: string) =>
  new StripeGateway({ env: { STRIPE_SECRET_KEY: key } } as unknown as AppConfig);

describe("StripeGateway", () => {
  it("only authorises the card, for the server's amount, tagged with the order", () => {
    expect(StripeGateway.paymentIntentParams(request)).toEqual({
      amount: 2993,
      currency: "eur",
      capture_method: "manual",
      receipt_email: "a@example.test",
      metadata: { orderId: "order-1" },
    });
  });

  it("sends one idempotency key per order and returns the client secret", async () => {
    const create = vi.fn().mockResolvedValue({ id: "pi_1", client_secret: "pi_1_secret" });
    const g = gateway("sk_test_x");
    Object.assign(g, { client: { paymentIntents: { create } } });
    expect(await g.authorize(request)).toEqual({
      paymentIntentId: "pi_1",
      clientSecret: "pi_1_secret",
    });
    expect(create).toHaveBeenCalledWith(StripeGateway.paymentIntentParams(request), {
      idempotencyKey: "payment-intent:order-1",
    });
    expect(paymentIntentIdempotencyKey("order-1")).toBe("payment-intent:order-1");
  });

  it("answers 503 when the server has no Stripe key, without calling Stripe", async () => {
    await expect(gateway(undefined).authorize(request)).rejects.toBeInstanceOf(
      PaymentsNotConfiguredException,
    );
  });

  it("cancels an authorisation once per order, and treats an already-cancelled one as done", async () => {
    const cancel = vi.fn().mockResolvedValue({ id: "pi_1", status: "canceled" });
    const g = gateway("sk_test_x");
    Object.assign(g, { client: { paymentIntents: { cancel } } });
    await g.cancelAuthorization("pi_1", "order-1");
    expect(cancel).toHaveBeenCalledWith("pi_1", {}, { idempotencyKey: "cancel:order-1" });

    cancel.mockRejectedValueOnce(
      new Stripe.errors.StripeInvalidRequestError({
        type: "invalid_request_error",
        code: "payment_intent_unexpected_state",
        message: "This PaymentIntent's status is canceled",
      }),
    );
    await expect(g.cancelAuthorization("pi_1", "order-1")).resolves.toBeUndefined();

    cancel.mockRejectedValueOnce(new Error("network down"));
    await expect(g.cancelAuthorization("pi_1", "order-1")).rejects.toThrow("network down");
  });
});
