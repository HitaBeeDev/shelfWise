import { ServiceUnavailableException } from "@nestjs/common";

export interface AuthorizationRequest {
  orderId: string;
  /** The server's total in cents: the only amount that is ever sent. */
  amountCents: number;
  email: string;
}

export interface Authorization {
  paymentIntentId: string;
  /** For Stripe's Payment Element in the browser; never stored. */
  clientSecret: string;
}

/**
 * The payment provider as checkout needs it. Stripe in production (StripeGateway); tests
 * swap in a fake, so no test ever calls Stripe.
 */
export abstract class PaymentGateway {
  /**
   * Starts a payment that only **authorises** the card (manual capture, CHECKLIST 14.1):
   * the money is taken later, after the webhook reserved the stock. Repeating the call
   * for the same order returns the same payment (idempotency key per order).
   */
  abstract authorize(request: AuthorizationRequest): Promise<Authorization>;

  /**
   * Releases an authorisation that will never be captured (the book sold out, the order
   * expired): the customer's bank drops the reserved amount, nothing is charged or refunded.
   * Safe to repeat: a PaymentIntent that is already cancelled counts as done.
   */
  abstract cancelAuthorization(paymentIntentId: string, orderId: string): Promise<void>;

  /**
   * Takes the authorised money (CHECKLIST 14.2 capture job). Safe to repeat: one
   * idempotency key per order, and a payment that is already captured counts as done.
   * Throws CaptureImpossibleError when the payment can never be captured (cancelled,
   * authorisation expired); any other error is worth retrying.
   */
  abstract capture(
    paymentIntentId: string,
    orderId: string,
  ): Promise<"captured" | "already-captured">;

  /**
   * Gives the whole captured amount back (the admin cancels a paid order, CHECKLIST 14.4).
   * Safe to repeat: one idempotency key per order, and a payment that is already fully
   * refunded counts as done. Stripe confirms with `charge.refunded`, which then finds the
   * order REFUNDED and does nothing.
   */
  abstract refund(paymentIntentId: string, orderId: string): Promise<void>;
}

/** The payment is in a state that can never be captured: retrying won't help. */
export class CaptureImpossibleError extends Error {
  constructor(
    readonly paymentIntentId: string,
    readonly status: string,
  ) {
    super(`PaymentIntent ${paymentIntentId} can't be captured: it is ${status}`);
  }
}

/** 503 when the API runs without a Stripe key: checkout is off, the rest of the shop works. */
export class PaymentsNotConfiguredException extends ServiceUnavailableException {
  constructor() {
    super("Payments aren't set up on this server.");
  }
}
