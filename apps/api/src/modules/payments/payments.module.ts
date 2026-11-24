import { Module } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { CartModule } from "../cart/cart.module.js";
import { AuthorizedPaymentHandler } from "./authorized-payment.handler.js";
import { CaptureWatchService } from "./capture-watch.service.js";
import { CapturedPaymentHandler } from "./captured-payment.handler.js";
import { DemoGateway } from "./demo/demo.gateway.js";
import { DemoPaymentsController } from "./demo/demo-payments.controller.js";
import { DemoPaymentsService } from "./demo/demo-payments.service.js";
import { DemoWebhook } from "./demo/demo-webhook.js";
import { EndedPaymentHandler } from "./ended-payment.handler.js";
import { GiftCardsController } from "./gift-cards/gift-cards.controller.js";
import { GiftCardsService } from "./gift-cards/gift-cards.service.js";
import { OrderExpiryService } from "./order-expiry.service.js";
import { PaymentJobs } from "./payment.jobs.js";
import { PaymentEventsService } from "./payment-events.service.js";
import { PaymentGateway } from "./payment-gateway.js";
import { PaymentsController } from "./payments.controller.js";
import { RefundedPaymentHandler } from "./refunded-payment.handler.js";
import { SavedMethodsController } from "./saved-methods.controller.js";
import { SavedMethodsService } from "./saved-methods.service.js";
import { StripeGateway } from "./stripe.gateway.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

/**
 * Stripe: the webhook (signature check, idempotency through StripeEvent), capture and cancel of authorised payments, expiry of abandoned orders.
 *
 * ★ The demo payment provider (CHECKLIST 25.8, `PAYMENT_PROVIDER=demo`): DemoGateway in
 * place of Stripe, `POST /payments/demo/confirm`, and DemoWebhook feeding Stripe-shaped
 * events into the same PaymentEventsService. Saved payment methods and gift cards
 * (purchase, balance, wallet/store credit, delivery email) live here too.
 *
 * Contract routes: payments.*, giftCards.*.
 */
@Module({
  imports: [CartModule],
  controllers: [
    PaymentsController,
    DemoPaymentsController,
    SavedMethodsController,
    GiftCardsController,
  ],
  providers: [
    StripeGateway,
    DemoGateway,
    DemoWebhook,
    {
      provide: PaymentGateway,
      inject: [AppConfig, StripeGateway, DemoGateway],
      useFactory: (config: AppConfig, stripe: StripeGateway, demo: DemoGateway) =>
        config.env.PAYMENT_PROVIDER === "demo" ? demo : stripe,
    },
    DemoPaymentsService,
    SavedMethodsService,
    GiftCardsService,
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
  exports: [PaymentGateway, PaymentJobs, GiftCardsService],
})
export class PaymentsModule {}
