import { Injectable } from "@nestjs/common";
import Stripe from "stripe";

import { AppConfig } from "../../config/config.module.js";
import {
  type Authorization,
  type AuthorizationRequest,
  PaymentGateway,
  PaymentNotRetryableError,
  PaymentsNotConfiguredException,
} from "./payment-gateway.js";
import { cancelAuthorization, capture } from "./stripe/stripe-capture.js";
import { refund, refundAmount } from "./stripe/stripe-refunds.js";
import {
  paymentIntentIdempotencyKey,
  paymentIntentParams,
  RETRYABLE,
} from "./stripe/stripe-requests.js";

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

  async authorize(request: AuthorizationRequest): Promise<Authorization> {
    const intent = await this.stripe().paymentIntents.create(paymentIntentParams(request), {
      idempotencyKey: paymentIntentIdempotencyKey(request.orderId),
    });
    if (!intent.client_secret) throw new Error(`PaymentIntent ${intent.id} has no client secret`);
    return { paymentIntentId: intent.id, clientSecret: intent.client_secret };
  }

  async resume(paymentIntentId: string): Promise<Authorization> {
    const intent = await this.stripe().paymentIntents.retrieve(paymentIntentId);
    if (!RETRYABLE.has(intent.status)) throw new PaymentNotRetryableError(intent.status);
    if (!intent.client_secret) throw new Error(`PaymentIntent ${intent.id} has no client secret`);
    return { paymentIntentId: intent.id, clientSecret: intent.client_secret };
  }

  cancelAuthorization(paymentIntentId: string, orderId: string): Promise<void> {
    return cancelAuthorization(this.stripe(), paymentIntentId, orderId);
  }

  capture(
    paymentIntentId: string,
    orderId: string,
    amountCents?: number,
  ): Promise<"captured" | "already-captured"> {
    return capture(this.stripe(), paymentIntentId, orderId, amountCents);
  }

  async updateAmount(paymentIntentId: string, orderId: string, amountCents: number): Promise<void> {
    await this.stripe().paymentIntents.update(
      paymentIntentId,
      { amount: amountCents },
      { idempotencyKey: `amount:${orderId}:${amountCents}` },
    );
  }

  refundAmount(
    paymentIntentId: string,
    orderId: string,
    amountCents: number,
    refundKey: string,
  ): Promise<void> {
    return refundAmount(this.stripe(), paymentIntentId, orderId, amountCents, refundKey);
  }

  refund(paymentIntentId: string, orderId: string): Promise<void> {
    return refund(this.stripe(), paymentIntentId, orderId);
  }

  private stripe(): Stripe {
    const key = this.config.env.STRIPE_SECRET_KEY;
    if (!key) throw new PaymentsNotConfiguredException();
    this.client ??= new Stripe(key, { maxNetworkRetries: 2, timeout: 20_000 });
    return this.client;
  }
}
