/** The order as the authorisation handler reads it (row locked). */
export interface OrderForAuthorization {
  status: string;
  totalCents: number;
  currency: string;
  stripePaymentIntentId: string | null;
}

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
 * the order exactly: its own PaymentIntent, the full server total in EUR, really
 * authorised. A mismatch is never "fixed up": nothing is reserved or captured, and the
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
  if (intent.amountCapturable !== order.totalCents) {
    return `authorised ${intent.amountCapturable} cents, order total ${order.totalCents}`;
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
  if (intent.amountReceived !== order.totalCents) {
    return `received ${intent.amountReceived} cents, order total ${order.totalCents}`;
  }
  return null;
}
