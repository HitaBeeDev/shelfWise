import { Module } from "@nestjs/common";

import { PaymentGateway } from "./payment-gateway.js";
import { StripeGateway } from "./stripe.gateway.js";

/**
 * Stripe: the webhook (signature check, idempotency through StripeEvent), capture and cancel of authorised payments.
 *
 * Contract routes: payments.*.
 */
@Module({
  providers: [{ provide: PaymentGateway, useClass: StripeGateway }],
  exports: [PaymentGateway],
})
export class PaymentsModule {}
