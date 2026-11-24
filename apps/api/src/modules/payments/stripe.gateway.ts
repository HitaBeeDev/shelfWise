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

/** PaymentIntent statuses that still take a (new) payment method. */
const RETRYABLE = new Set(["requires_payment_method", "requires_confirmation", "requires_action"]);

/** One payment per order: Stripe returns the same PaymentIntent for a repeated request. */
export const paymentIntentIdempotencyKey = (orderId: string) => `payment-intent:${orderId}`;
/** One capture per order (CHECKLIST 14.2). */
export const captureIdempotencyKey = (orderId: string) => `capture:${orderId}`;
/** One cancellation per order. */
export const cancelIdempotencyKey = (orderId: string) => `cancel:${orderId}`;
/** One full refund per order (CHECKLIST 14.4). */
export const refundIdempotencyKey = (orderId: string) => `refund:${orderId}`;

/**
 * PaymentGateway on Stripe. The client is built on first use, so the API starts without
 * STRIPE_SECRET_KEY (test-mode keys only, enforced by the env schema) and only checkout
 * answers 503.
 */
@Injectable()
export class StripeGateway extends PaymentGateway {
  private client: Stripe | undefined;

  constructor(private readonly config: AppConfig) {
    super();
  }

  /** The PaymentIntent parameters, separate so a unit test can pin every one of them. */
  static paymentIntentParams(request: AuthorizationRequest): Stripe.PaymentIntentCreateParams {
    return {
      amount: request.amountCents,
      currency: "eur",
      // ★ Authorise only. Stock is reserved in the webhook, then the payment is captured;
      // a sold-out book cancels the authorisation, so nobody is charged and refunded.
      capture_method: "manual",
      // No payment_method_types: Stripe offers the methods enabled in the Dashboard that
      // support manual capture (dynamic payment methods, the default on current API versions).
      receipt_email: request.email,
      // The webhook finds the order by this, never by anything the browser says.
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
      // Already cancelled (or captured meanwhile, which the capture path handles): done.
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
        // Less than authorised: Stripe releases the rest of the authorisation.
        amountCents === undefined ? {} : { amount_to_capture: amountCents },
        { idempotencyKey: captureIdempotencyKey(orderId) },
      );
      return "captured";
    } catch (error) {
      if (!isUnexpectedState(error)) throw error; // network, Stripe down: retry
      // Not capturable now: find out why. Captured already is success; anything else
      // (cancelled, authorisation expired) will never become capturable.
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
      // No amount: everything that was captured.
      await this.stripe().refunds.create(
        { payment_intent: paymentIntentId, metadata: { orderId } },
        { idempotencyKey: refundIdempotencyKey(orderId) },
      );
    } catch (error) {
      // Refunded already (e.g. from the Stripe dashboard): done.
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

/** Stripe's error for "this PaymentIntent can't be cancelled in its current state". */
function isUnexpectedState(error: unknown): boolean {
  return (
    error instanceof Stripe.errors.StripeInvalidRequestError &&
    error.code === "payment_intent_unexpected_state"
  );
}
