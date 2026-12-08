/** Read under the row lock. */
export interface OrderForAuthorization {
  status: string;
  totalCents: number;
  /** The PaymentIntent is for the rest. */
  giftCardCents?: number;
  currency: string;
  stripePaymentIntentId: string | null;
}

export const due = (order: Pick<OrderForAuthorization, "totalCents" | "giftCardCents">) =>
  order.totalCents - (order.giftCardCents ?? 0);

export interface AuthorizedIntent {
  id: string;
  status: string;
  currency: string;
  amountCapturable: number;
}

/**
 * The signature only proves who sent the event; it must also match the order exactly: its
 * own PaymentIntent, the full amount due in EUR, really authorised. A mismatch is never
 * fixed up: nothing is reserved and the order expires untouched.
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

export interface CapturedIntent {
  id: string;
  status: string;
  currency: string;
  amountReceived: number;
}

/**
 * Null when the event may mark the order PAID.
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
