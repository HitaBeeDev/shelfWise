import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { AuthorizedPaymentHandler } from "./authorized-payment.handler.js";
import { CaptureWatchService } from "./capture-watch.service.js";
import { CapturedPaymentHandler } from "./captured-payment.handler.js";
import { EndedPaymentHandler } from "./ended-payment.handler.js";
import { OrderExpiryService } from "./order-expiry.service.js";
import { PaymentJobs } from "./payment.jobs.js";
import { PaymentEventsService } from "./payment-events.service.js";
import { PaymentGateway } from "./payment-gateway.js";
import { PaymentsController } from "./payments.controller.js";
import { RefundedPaymentHandler } from "./refunded-payment.handler.js";
import { StripeGateway } from "./stripe.gateway.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

/**
 * Stripe: the webhook (signature check, idempotency through StripeEvent), capture and cancel of authorised payments, expiry of abandoned orders.
 *
 * Contract routes: payments.*.
 */
@Module({
  imports: [CartModule],
  controllers: [PaymentsController],
  providers: [
    { provide: PaymentGateway, useClass: StripeGateway },
    StripeWebhookVerifier,
    PaymentEventsService,
    AuthorizedPaymentHandler,
    CapturedPaymentHandler,
    EndedPaymentHandler,
    RefundedPaymentHandler,
    PaymentJobs,
    OrderExpiryService,
    CaptureWatchService,
  ],
  exports: [PaymentGateway, PaymentJobs],
})
export class PaymentsModule {}
