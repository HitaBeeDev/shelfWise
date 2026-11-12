import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

import { AppConfig } from "../../config/config.module.js";

/** How old a signed delivery may be: Stripe's default, against replayed requests. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * ★ Stripe webhook signature check (CHECKLIST 14.2). `constructEvent` recomputes the
 * HMAC-SHA256 of the **raw** request body with STRIPE_WEBHOOK_SECRET and compares it with
 * the `Stripe-Signature` header (constant time, timestamp within 5 minutes). Parsed and
 * re-serialised JSON would never match, hence `rawBody: true` in main.ts. Only a request
 * that passes is ever treated as coming from Stripe.
 *
 * Static `Stripe.webhooks`: verifying needs the signing secret, not an API key.
 */
@Injectable()
export class StripeWebhookVerifier {
  constructor(private readonly config: AppConfig) {}

  verify(rawBody: Buffer | undefined, signature: string | undefined): Stripe.Event {
    const secret = this.config.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new ServiceUnavailableException("Stripe webhooks aren't set up.");
    if (!rawBody) {
      // A server started without rawBody: true would reject every event; say so loudly.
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
