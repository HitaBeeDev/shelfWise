import { Module } from "@nestjs/common";

import { PaymentEventsService } from "./payment-events.service.js";
import { PaymentGateway } from "./payment-gateway.js";
import { PaymentsController } from "./payments.controller.js";
import { StripeGateway } from "./stripe.gateway.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

/**
 * Stripe: the webhook (signature check, idempotency through StripeEvent), capture and cancel of authorised payments.
 *
 * Contract routes: payments.*.
 */
@Module({
  controllers: [PaymentsController],
  providers: [
    { provide: PaymentGateway, useClass: StripeGateway },
    StripeWebhookVerifier,
    PaymentEventsService,
  ],
  exports: [PaymentGateway],
})
export class PaymentsModule {}
