import Stripe from "stripe";

import type { AppConfig } from "../../config/config.module.js";
import { CaptureImpossibleError, PaymentsNotConfiguredException } from "./payment-gateway.js";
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

  it("refunds everything once per order, and treats an already-refunded payment as done", async () => {
    const create = vi.fn().mockResolvedValue({ id: "re_1", status: "succeeded" });
    const g = gateway("sk_test_x");
    Object.assign(g, { client: { refunds: { create } } });
    await g.refund("pi_1", "order-1");
    expect(create).toHaveBeenCalledWith(
      { payment_intent: "pi_1", metadata: { orderId: "order-1" } }, // no amount: all of it
      { idempotencyKey: "refund:order-1" },
    );

    create.mockRejectedValueOnce(
      new Stripe.errors.StripeInvalidRequestError({
        type: "invalid_request_error",
        code: "charge_already_refunded",
        message: "Charge ch_1 has already been refunded.",
      }),
    );
    await expect(g.refund("pi_1", "order-1")).resolves.toBeUndefined();

    create.mockRejectedValueOnce(new Error("network down"));
    await expect(g.refund("pi_1", "order-1")).rejects.toThrow("network down");
  });

  it("captures once per order; already captured is done; cancelled can never be captured", async () => {
    const unexpected = () =>
      new Stripe.errors.StripeInvalidRequestError({
        type: "invalid_request_error",
        code: "payment_intent_unexpected_state",
        message: "This PaymentIntent could not be captured",
      });
    const capture = vi.fn().mockResolvedValue({ id: "pi_1", status: "succeeded" });
    const retrieve = vi.fn();
    const g = gateway("sk_test_x");
    Object.assign(g, { client: { paymentIntents: { capture, retrieve } } });

    expect(await g.capture("pi_1", "order-1")).toBe("captured");
    expect(capture).toHaveBeenCalledWith("pi_1", {}, { idempotencyKey: "capture:order-1" });

    capture.mockRejectedValueOnce(unexpected());
    retrieve.mockResolvedValueOnce({ id: "pi_1", status: "succeeded" });
    expect(await g.capture("pi_1", "order-1")).toBe("already-captured");

    capture.mockRejectedValueOnce(unexpected());
    retrieve.mockResolvedValueOnce({ id: "pi_1", status: "canceled" });
    await expect(g.capture("pi_1", "order-1")).rejects.toBeInstanceOf(CaptureImpossibleError);

    capture.mockRejectedValueOnce(new Error("network down"));
    await expect(g.capture("pi_1", "order-1")).rejects.toThrow("network down"); // retried
  });
});
