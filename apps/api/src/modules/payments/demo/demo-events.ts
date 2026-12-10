import type Stripe from "stripe";

import {
  event,
  eventId,
  hash,
  intent,
  type IntentFacts,
  randomEventId,
} from "./demo-event-shapes.js";

/*
 * Stripe-shaped events with just the fields the handlers read. They go through the same
 * PaymentEventsService as Stripe's webhooks, so the demo exercises the real pipeline.
 */

export const demoPaymentIntentId = (orderId: string) =>
  `pi_demo_${hash(`payment-intent:${orderId}`).slice(0, 24)}`;

export const isDemoPaymentIntentId = (id: string) => /^pi_demo_[0-9a-f]{24}$/.test(id);

export const authorizedEvent = (facts: IntentFacts): Stripe.Event =>
  event(
    eventId("authorized", facts.paymentIntentId),
    "payment_intent.amount_capturable_updated",
    intent(facts, { status: "requires_capture", amount_capturable: facts.amountCents }),
  );

export const capturedEvent = (facts: IntentFacts): Stripe.Event =>
  event(
    eventId("captured", facts.paymentIntentId),
    "payment_intent.succeeded",
    intent(facts, { status: "succeeded", amount_received: facts.amountCents }),
  );

export const failedEvent = (
  facts: IntentFacts,
  declineCode: string,
  message: string,
): Stripe.Event =>
  event(
    randomEventId(),
    "payment_intent.payment_failed",
    intent(facts, {
      status: "requires_payment_method",
      last_payment_error: {
        type: "card_error",
        code: declineCode,
        decline_code: declineCode,
        message,
      },
    }),
  );

/**
 * `amount_refunded` is cumulative, as at Stripe.
 */
export const refundedEvent = (
  facts: IntentFacts,
  refund: { refundKey: string; amountRefundedCents: number } = {
    refundKey: "full",
    amountRefundedCents: facts.amountCents,
  },
): Stripe.Event =>
  event(eventId(`refunded:${refund.refundKey}`, facts.paymentIntentId), "charge.refunded", {
    id: `ch_demo_${hash(facts.paymentIntentId).slice(0, 24)}`,
    object: "charge",
    payment_intent: facts.paymentIntentId,
    amount: facts.amountCents,
    amount_refunded: refund.amountRefundedCents,
    refunded: refund.amountRefundedCents >= facts.amountCents,
    currency: "eur",
    metadata: { orderId: facts.orderId },
  });
