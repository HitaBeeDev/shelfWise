import { createHash, randomBytes } from "node:crypto";

import type Stripe from "stripe";

/*
 * Stripe-shaped events with just the fields the handlers read. They go through the same
 * PaymentEventsService as Stripe's webhooks, so the demo exercises the real pipeline.
 */

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export const demoPaymentIntentId = (orderId: string) =>
  `pi_demo_${hash(`payment-intent:${orderId}`).slice(0, 24)}`;

export const isDemoPaymentIntentId = (id: string) => /^pi_demo_[0-9a-f]{24}$/.test(id);

/**
 * Deterministic where Stripe sends one event per fact, so repeats are recognised; random
 * for failures, which can happen many times on one PaymentIntent.
 */
const eventId = (fact: string, paymentIntentId: string) =>
  `evt_demo_${hash(`${fact}:${paymentIntentId}`).slice(0, 24)}`;
const randomEventId = () => `evt_demo_${randomBytes(12).toString("hex")}`;

interface IntentFacts {
  paymentIntentId: string;
  orderId: string;
  amountCents: number;
  method: string;
}

function event(id: string, type: Stripe.Event.Type, object: unknown): Stripe.Event {
  return {
    id,
    object: "event",
    type,
    api_version: "demo",
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    pending_webhooks: 0,
    request: { id: null, idempotency_key: null },
    data: { object },
  } as unknown as Stripe.Event;
}

function intent(facts: IntentFacts, fields: Partial<Stripe.PaymentIntent>) {
  return {
    id: facts.paymentIntentId,
    object: "payment_intent",
    amount: facts.amountCents,
    currency: "eur",
    capture_method: "manual",
    payment_method_types: [facts.method],
    metadata: { orderId: facts.orderId },
    livemode: false,
    amount_capturable: 0,
    amount_received: 0,
    last_payment_error: null,
    ...fields,
  };
}

export const authorizedEvent = (facts: IntentFacts) =>
  event(
    eventId("authorized", facts.paymentIntentId),
    "payment_intent.amount_capturable_updated",
    intent(facts, { status: "requires_capture", amount_capturable: facts.amountCents }),
  );

export const capturedEvent = (facts: IntentFacts) =>
  event(
    eventId("captured", facts.paymentIntentId),
    "payment_intent.succeeded",
    intent(facts, { status: "succeeded", amount_received: facts.amountCents }),
  );

export const failedEvent = (facts: IntentFacts, declineCode: string, message: string) =>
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
) =>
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
