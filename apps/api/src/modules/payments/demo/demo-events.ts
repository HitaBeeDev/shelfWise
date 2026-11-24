import { createHash, randomBytes } from "node:crypto";

import type Stripe from "stripe";

/*
 * ★ The demo provider's "webhook events" (CHECKLIST 25.8): Stripe-shaped `Stripe.Event`
 * objects with just the fields the handlers read. They go through the very same
 * PaymentEventsService.handle() as Stripe's signed webhooks, so the demo exercises the
 * real pipeline: idempotency per event id, the amount/currency/intent checks, stock
 * reservation, the capture job, the refund rules. Pure, so a test pins their shape.
 */

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/** One PaymentIntent per order, like Stripe's idempotency key `payment-intent:{orderId}`. */
export const demoPaymentIntentId = (orderId: string) =>
  `pi_demo_${hash(`payment-intent:${orderId}`).slice(0, 24)}`;

export const isDemoPaymentIntentId = (id: string) => /^pi_demo_[0-9a-f]{24}$/.test(id);

/**
 * Event ids: deterministic where Stripe sends one event per fact (authorised, captured,
 * refunded), so a repeat is recognised as a duplicate; random for failures, which can
 * happen many times on one PaymentIntent.
 */
const eventId = (fact: string, paymentIntentId: string) =>
  `evt_demo_${hash(`${fact}:${paymentIntentId}`).slice(0, 24)}`;
const randomEventId = () => `evt_demo_${randomBytes(12).toString("hex")}`;

interface IntentFacts {
  paymentIntentId: string;
  orderId: string;
  /** What the payment method is charged (order total − gift cards), in cents. */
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

/** `payment_intent.amount_capturable_updated`: authorised, waiting for capture. */
export const authorizedEvent = (facts: IntentFacts) =>
  event(
    eventId("authorized", facts.paymentIntentId),
    "payment_intent.amount_capturable_updated",
    intent(facts, { status: "requires_capture", amount_capturable: facts.amountCents }),
  );

/** `payment_intent.succeeded`: captured. */
export const capturedEvent = (facts: IntentFacts) =>
  event(
    eventId("captured", facts.paymentIntentId),
    "payment_intent.succeeded",
    intent(facts, { status: "succeeded", amount_received: facts.amountCents }),
  );

/** `payment_intent.payment_failed`: declined; the intent takes another method. */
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
 * `charge.refunded`: money went back. `amount_refunded` is cumulative, as at Stripe; the
 * charge counts as `refunded` once all of it is back. One event per refund (`refundKey`).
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
