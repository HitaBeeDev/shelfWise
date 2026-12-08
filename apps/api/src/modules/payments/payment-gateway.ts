import { ConflictException, ServiceUnavailableException } from "@nestjs/common";
import type { PaymentProvider } from "@shelfwise/shared";

export interface AuthorizationRequest {
  orderId: string;
  /** Always the server's total. */
  amountCents: number;
  email: string;
}

export interface Authorization {
  paymentIntentId: string;
  /** Never stored. */
  clientSecret: string;
}

/**
 */
export abstract class PaymentGateway {
  readonly provider: PaymentProvider = "stripe";

  /**
   * Manual capture: money is taken only after the webhook reserves stock. Idempotent per
   * order.
   */
  abstract authorize(request: AuthorizationRequest): Promise<Authorization>;

  /**
   * Reuses the PaymentIntent for another attempt, never creating a second one, so an order
   * can't be paid twice.
   */
  abstract resume(paymentIntentId: string, orderId: string): Promise<Authorization>;

  /** Idempotent: an already cancelled PaymentIntent counts as done. */
  abstract cancelAuthorization(paymentIntentId: string, orderId: string): Promise<void>;

  /**
   * Idempotent per order. Throws CaptureImpossibleError when retrying can't help; any other
   * error is worth retrying.
   */
  abstract capture(
    paymentIntentId: string,
    orderId: string,
    /** Less than authorised when lines were cancelled; the rest is released. */
    amountCents?: number,
  ): Promise<"captured" | "already-captured">;

  abstract updateAmount(
    paymentIntentId: string,
    orderId: string,
    amountCents: number,
  ): Promise<void>;

  /**
   * `refundedBeforeCents` lets the provider's cumulative `amount_refunded` tell when
   * everything has been given back.
   */
  abstract refundAmount(
    paymentIntentId: string,
    orderId: string,
    amountCents: number,
    refundKey: string,
    refundedBeforeCents: number,
  ): Promise<void>;

  /** Idempotent per order. */
  abstract refund(paymentIntentId: string, orderId: string): Promise<void>;
}

export class CaptureImpossibleError extends Error {
  constructor(
    readonly paymentIntentId: string,
    readonly status: string,
  ) {
    super(`PaymentIntent ${paymentIntentId} can't be captured: it is ${status}`);
  }
}

export class PaymentNotRetryableError extends ConflictException {
  constructor(status: string) {
    super(`This payment can't be retried any more (it is ${status}).`);
  }
}

/** Without a Stripe key checkout is off, but the rest of the shop works. */
export class PaymentsNotConfiguredException extends ServiceUnavailableException {
  constructor() {
    super("Payments aren't set up on this server.");
  }
}
