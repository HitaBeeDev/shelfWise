import Stripe from "stripe";

import type { AuthorizationRequest } from "../payment-gateway.js";

/** Statuses in which the customer can try paying again. */
export const RETRYABLE = new Set([
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
]);

/** Keyed per order, so a retried request never authorizes, captures or refunds twice. */
export const paymentIntentIdempotencyKey = (orderId: string) => `payment-intent:${orderId}`;
export const captureIdempotencyKey = (orderId: string) => `capture:${orderId}`;
export const cancelIdempotencyKey = (orderId: string) => `cancel:${orderId}`;
export const refundIdempotencyKey = (orderId: string) => `refund:${orderId}`;

/** What Stripe gets for an order: never anything the browser sent but the order id. */
export function paymentIntentParams(
  request: AuthorizationRequest,
): Stripe.PaymentIntentCreateParams {
  return {
    amount: request.amountCents,
    currency: "eur",
    // Stock is reserved in the webhook before capture, so a sold-out book cancels the
    // authorisation instead of charging and refunding.
    capture_method: "manual",
    // No payment_method_types: Stripe offers the Dashboard's methods that support manual
    // capture.
    receipt_email: request.email,
    // The webhook finds the order by this, never by anything the browser sends.
    metadata: { orderId: request.orderId },
  };
}

/** Stripe's answer when a PaymentIntent is no longer in a state the call needs. */
export function isUnexpectedState(error: unknown): boolean {
  return (
    error instanceof Stripe.errors.StripeInvalidRequestError &&
    error.code === "payment_intent_unexpected_state"
  );
}
