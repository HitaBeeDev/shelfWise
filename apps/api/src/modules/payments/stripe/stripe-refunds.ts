import Stripe from "stripe";

import { refundIdempotencyKey } from "./stripe-requests.js";

/** Part of a payment back, keyed per return so a retry never refunds twice. */
export async function refundAmount(
  stripe: Stripe,
  paymentIntentId: string,
  orderId: string,
  amountCents: number,
  refundKey: string,
): Promise<void> {
  await stripe.refunds.create(
    { payment_intent: paymentIntentId, amount: amountCents, metadata: { orderId } },
    { idempotencyKey: `refund:${orderId}:${refundKey}` },
  );
}

export async function refund(
  stripe: Stripe,
  paymentIntentId: string,
  orderId: string,
): Promise<void> {
  try {
    await stripe.refunds.create(
      { payment_intent: paymentIntentId, metadata: { orderId } },
      { idempotencyKey: refundIdempotencyKey(orderId) },
    );
  } catch (error) {
    // e.g. refunded from the Stripe Dashboard.
    if (
      error instanceof Stripe.errors.StripeInvalidRequestError &&
      error.code === "charge_already_refunded"
    ) {
      return;
    }
    throw error;
  }
}
