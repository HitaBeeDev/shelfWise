import { Injectable } from "@nestjs/common";
import Stripe from "stripe";

import { AppConfig } from "../../config/config.module.js";
import {
  type Authorization,
  type AuthorizationRequest,
  CaptureImpossibleError,
  PaymentGateway,
  PaymentNotRetryableError,
  PaymentsNotConfiguredException,
} from "./payment-gateway.js";

const RETRYABLE = new Set(["requires_payment_method", "requires_confirmation", "requires_action"]);

export const paymentIntentIdempotencyKey = (orderId: string) => `payment-intent:${orderId}`;
export const captureIdempotencyKey = (orderId: string) => `capture:${orderId}`;
export const cancelIdempotencyKey = (orderId: string) => `cancel:${orderId}`;
export const refundIdempotencyKey = (orderId: string) => `refund:${orderId}`;

/**
 * The client is built on first use, so the API starts without STRIPE_SECRET_KEY and only
 * checkout answers 503.
 */
@Injectable()
export class StripeGateway extends PaymentGateway {
  private client: Stripe | undefined;

  constructor(private readonly config: AppConfig) {
    super();
  }

  static paymentIntentParams(request: AuthorizationRequest): Stripe.PaymentIntentCreateParams {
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

  async authorize(request: AuthorizationRequest): Promise<Authorization> {
    const intent = await this.stripe().paymentIntents.create(
      StripeGateway.paymentIntentParams(request),
      { idempotencyKey: paymentIntentIdempotencyKey(request.orderId) },
    );
    if (!intent.client_secret) throw new Error(`PaymentIntent ${intent.id} has no client secret`);
    return { paymentIntentId: intent.id, clientSecret: intent.client_secret };
  }

  async resume(paymentIntentId: string): Promise<Authorization> {
    const intent = await this.stripe().paymentIntents.retrieve(paymentIntentId);
    if (!RETRYABLE.has(intent.status)) throw new PaymentNotRetryableError(intent.status);
    if (!intent.client_secret) throw new Error(`PaymentIntent ${intent.id} has no client secret`);
    return { paymentIntentId: intent.id, clientSecret: intent.client_secret };
  }

  async cancelAuthorization(paymentIntentId: string, orderId: string): Promise<void> {
    try {
      await this.stripe().paymentIntents.cancel(
        paymentIntentId,
        {},
        { idempotencyKey: cancelIdempotencyKey(orderId) },
      );
    } catch (error) {
      // Already cancelled, or captured meanwhile (the capture path handles that).
      if (isUnexpectedState(error)) return;
      throw error;
    }
  }

  async capture(
    paymentIntentId: string,
    orderId: string,
    amountCents?: number,
  ): Promise<"captured" | "already-captured"> {
    try {
      await this.stripe().paymentIntents.capture(
        paymentIntentId,
        // Stripe releases the rest of the authorisation.
        amountCents === undefined ? {} : { amount_to_capture: amountCents },
        { idempotencyKey: captureIdempotencyKey(orderId) },
      );
      return "captured";
    } catch (error) {
      if (!isUnexpectedState(error)) throw error; // worth retrying
      // Already captured is success; anything else will never become capturable.
      const intent = await this.stripe().paymentIntents.retrieve(paymentIntentId);
      if (intent.status === "succeeded") return "already-captured";
      throw new CaptureImpossibleError(paymentIntentId, intent.status);
    }
  }

  async updateAmount(paymentIntentId: string, orderId: string, amountCents: number): Promise<void> {
    await this.stripe().paymentIntents.update(
      paymentIntentId,
      { amount: amountCents },
      { idempotencyKey: `amount:${orderId}:${amountCents}` },
    );
  }

  async refundAmount(
    paymentIntentId: string,
    orderId: string,
    amountCents: number,
    refundKey: string,
  ): Promise<void> {
    await this.stripe().refunds.create(
      { payment_intent: paymentIntentId, amount: amountCents, metadata: { orderId } },
      { idempotencyKey: `refund:${orderId}:${refundKey}` },
    );
  }

  async refund(paymentIntentId: string, orderId: string): Promise<void> {
    try {
      await this.stripe().refunds.create(
        { payment_intent: paymentIntentId, metadata: { orderId } },
        { idempotencyKey: refundIdempotencyKey(orderId) },
      );
    } catch (error) {
      // e.g. refunded from the Stripe Dashboard.
      if (
        error instanceof Stripe.errors.StripeInvalidRequestError &&
        error.code === "charge_already_refunded"
      ) {
        return;
      }
      throw error;
    }
  }

  private stripe(): Stripe {
    const key = this.config.env.STRIPE_SECRET_KEY;
    if (!key) throw new PaymentsNotConfiguredException();
    this.client ??= new Stripe(key, { maxNetworkRetries: 2, timeout: 20_000 });
    return this.client;
  }
}

function isUnexpectedState(error: unknown): boolean {
  return (
    error instanceof Stripe.errors.StripeInvalidRequestError &&
    error.code === "payment_intent_unexpected_state"
  );
}
