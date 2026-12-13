import { Module } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { CartModule } from "../cart/cart.module.js";
import { AuthorizedPaymentHandler } from "./authorized-payment.handler.js";
import { SoldOutOrders } from "./authorized-payment/sold-out-order.service.js";
import { CaptureRequeueService } from "./capture-requeue.service.js";
import { CaptureWatchService } from "./capture-watch.service.js";
import { CapturedPaymentHandler } from "./captured-payment.handler.js";
import { DemoGateway } from "./demo/demo.gateway.js";
import { DemoPaymentsController } from "./demo/demo-payments.controller.js";
import { DemoPaymentsService } from "./demo/demo-payments.service.js";
import { DemoWebhook } from "./demo/demo-webhook.js";
import { EndedPaymentHandler } from "./ended-payment.handler.js";
import { GiftCardDeliveryService } from "./gift-cards/gift-card-delivery.service.js";
import { GiftCardPurchaseService } from "./gift-cards/gift-card-purchase.service.js";
import { GiftCardWalletService } from "./gift-cards/gift-card-wallet.service.js";
import { GiftCardsController } from "./gift-cards/gift-cards.controller.js";
import { OrderExpiryService } from "./order-expiry.service.js";
import { PaymentJobs } from "./payment.jobs.js";
import { PaymentCapture } from "./payment-capture.service.js";
import { PaymentEventsService } from "./payment-events.service.js";
import { PaymentGateway } from "./payment-gateway.js";
import { PaymentsController } from "./payments.controller.js";
import { RefundedPaymentHandler } from "./refunded-payment.handler.js";
import { SavedMethodsController } from "./saved-methods.controller.js";
import { SavedMethodsService } from "./saved-methods.service.js";
import { StripeGateway } from "./stripe.gateway.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

/**
 * With `PAYMENT_PROVIDER=demo`, DemoGateway replaces Stripe and DemoWebhook feeds
 * Stripe-shaped events into the same PaymentEventsService.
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
    GiftCardPurchaseService,
    GiftCardWalletService,
    GiftCardDeliveryService,
    StripeWebhookVerifier,
    PaymentEventsService,
    AuthorizedPaymentHandler,
    SoldOutOrders,
    CapturedPaymentHandler,
    EndedPaymentHandler,
    RefundedPaymentHandler,
    PaymentJobs,
    PaymentCapture,
    OrderExpiryService,
    CaptureRequeueService,
    CaptureWatchService,
  ],
  exports: [PaymentGateway, PaymentJobs],
})
export class PaymentsModule {}
