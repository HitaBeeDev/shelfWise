import type { RawBodyRequest } from "@nestjs/common";
import { Controller, Headers, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import type { Request } from "express";

import { PaymentEventsService } from "./payment-events.service.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

/**
 * Stripe's events are the only proof of payment the shop accepts; the signature over the
 * raw body is the authentication. A 5xx makes Stripe retry.
 */
@Controller("payments")
export class PaymentsController {
  constructor(
    private readonly verifier: StripeWebhookVerifier,
    private readonly events: PaymentEventsService,
  ) {}

  @Post("webhook")
  @HttpCode(HttpStatus.NO_CONTENT)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers("stripe-signature") signature: string | undefined,
  ): Promise<void> {
    const event = this.verifier.verify(req.rawBody, signature);
    await this.events.handle(event);
  }
}
