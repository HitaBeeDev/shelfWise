import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

import { AppConfig } from "../../config/config.module.js";

/** Stripe's default, against replayed requests. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Verifies over the raw body: re-serialised JSON would never match, hence `rawBody: true`
 * in main.ts. Uses static `Stripe.webhooks` because verifying needs only the signing secret.
 */
@Injectable()
export class StripeWebhookVerifier {
  constructor(private readonly config: AppConfig) {}

  verify(rawBody: Buffer | undefined, signature: string | undefined): Stripe.Event {
    const secret = this.config.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new ServiceUnavailableException("Stripe webhooks aren't set up.");
    if (!rawBody) {
      throw new Error("Stripe webhook without a raw body: create the app with rawBody: true");
    }
    if (!signature) throw new BadRequestException("Missing Stripe-Signature header.");
    try {
      return Stripe.webhooks.constructEvent(rawBody, signature, secret, WEBHOOK_TOLERANCE_SECONDS);
    } catch {
      throw new BadRequestException("Invalid Stripe signature.");
    }
  }
}
