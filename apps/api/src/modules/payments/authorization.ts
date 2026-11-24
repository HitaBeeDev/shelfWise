/** The order as the authorisation handler reads it (row locked). */
export interface OrderForAuthorization {
  status: string;
  totalCents: number;
  /** Paid by gift cards (CHECKLIST 25.8); the PaymentIntent is for the rest. Default 0. */
  giftCardCents?: number;
  currency: string;
  stripePaymentIntentId: string | null;
}

/** What the payment method is charged: the total minus gift cards. */
export const due = (order: Pick<OrderForAuthorization, "totalCents" | "giftCardCents">) =>
  order.totalCents - (order.giftCardCents ?? 0);

/** The PaymentIntent fields that matter, from the webhook event. */
export interface AuthorizedIntent {
  id: string;
  status: string;
  currency: string;
  amountCapturable: number;
}

/**
 * Why an authorisation must not reserve stock for this order, or null when it may (pure).
 * The webhook only trusts Stripe's signature for *who* sent it; the event must also match
 * the order exactly: its own PaymentIntent, the full amount due in EUR (the server total
 * minus what gift cards pay), really authorised. A mismatch is never "fixed up": nothing is reserved or captured, and the
 * order expires untouched.
 */
export function authorizationMismatch(
  order: OrderForAuthorization,
  intent: AuthorizedIntent,
): string | null {
  if (order.stripePaymentIntentId !== intent.id) {
    return `PaymentIntent ${intent.id} is not this order's (${order.stripePaymentIntentId ?? "none"})`;
  }
  if (intent.status !== "requires_capture")
    return `PaymentIntent is ${intent.status}, not authorised`;
  if (intent.currency !== "eur" || order.currency !== "EUR") {
    return `currency ${intent.currency} / ${order.currency}`;
  }
  if (intent.amountCapturable !== due(order)) {
    return `authorised ${intent.amountCapturable} cents, amount due ${due(order)}`;
  }
  return null;
}

/** The PaymentIntent fields of a `payment_intent.succeeded` event. */
export interface CapturedIntent {
  id: string;
  status: string;
  currency: string;
  amountReceived: number;
}

/**
 * Why a "captured" event must not mark this order PAID, or null when it may (pure): the
 * order's own PaymentIntent, succeeded, the full total received in EUR.
 */
export function captureMismatch(
  order: Omit<OrderForAuthorization, "status">,
  intent: CapturedIntent,
): string | null {
  if (order.stripePaymentIntentId !== intent.id) {
    return `PaymentIntent ${intent.id} is not this order's (${order.stripePaymentIntentId ?? "none"})`;
  }
  if (intent.status !== "succeeded") return `PaymentIntent is ${intent.status}, not captured`;
  if (intent.currency !== "eur" || order.currency !== "EUR") {
    return `currency ${intent.currency} / ${order.currency}`;
  }
  if (intent.amountReceived !== due(order)) {
    return `received ${intent.amountReceived} cents, amount due ${due(order)}`;
  }
  return null;
}
