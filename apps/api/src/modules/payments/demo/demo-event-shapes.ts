import { createHash, randomBytes } from "node:crypto";

import type Stripe from "stripe";

export const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Deterministic where Stripe sends one event per fact, so repeats are recognised; random
 * for failures, which can happen many times on one PaymentIntent.
 */
export const eventId = (fact: string, paymentIntentId: string) =>
  `evt_demo_${hash(`${fact}:${paymentIntentId}`).slice(0, 24)}`;
export const randomEventId = () => `evt_demo_${randomBytes(12).toString("hex")}`;

export interface IntentFacts {
  paymentIntentId: string;
  orderId: string;
  amountCents: number;
  method: string;
}

/** A Stripe.Event envelope around the given object. */
export function event(id: string, type: Stripe.Event.Type, object: unknown): Stripe.Event {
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

/** A manual-capture PaymentIntent in EUR for the order. */
export function intent(facts: IntentFacts, fields: Partial<Stripe.PaymentIntent>) {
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
