import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { PaymentsModule } from "../payments/payments.module.js";
import { AdminSupportService } from "./after-sales/admin-support.service.js";
import { AfterSalesController } from "./after-sales/after-sales.controller.js";
import { AfterSalesEmails } from "./after-sales/after-sales-emails.js";
import { CarrierService } from "./after-sales/carrier.service.js";
import { BuyAgainService } from "./after-sales/order-changes/buy-again.service.js";
import { ChangeFollowUp } from "./after-sales/order-changes/change-follow-up.service.js";
import { DeliveryChangeService } from "./after-sales/order-changes/delivery-change.service.js";
import { OrderCancellationService } from "./after-sales/order-changes/order-cancellation.service.js";
import { ParcelTrackingService } from "./after-sales/parcel-tracking.service.js";
import { AdminReturnsService } from "./after-sales/returns/admin-returns.service.js";
import { ReturnNotices } from "./after-sales/returns/return-notices.js";
import { ReturnsService } from "./after-sales/returns/returns.service.js";
import { SupportService } from "./after-sales/support.service.js";
import { TrackingNotices } from "./after-sales/tracking-notices.js";
import {
  SupportController,
  TrackingController,
} from "./after-sales/tracking-support.controller.js";
import { CheckoutController } from "./checkout/checkout.controller.js";
import { CheckoutService } from "./checkout/checkout.service.js";
import { CheckoutQuoteService } from "./checkout/checkout-quote.service.js";
import { InvoicesService } from "./invoice/invoices.service.js";
import { OrderActionsService } from "./order-actions.service.js";
import { ActionFollowUp } from "./order-actions/action-follow-up.service.js";
import { OrderEmails } from "./order-emails.js";
import { OrderPaymentService } from "./order-payment.service.js";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";
import { PlacesService } from "./places.service.js";
import { OpenPlzSource, PlacesSource } from "./places.source.js";

@Module({
  imports: [CartModule, PaymentsModule],
  controllers: [
    CheckoutController,
    OrdersController,
    AfterSalesController,
    TrackingController,
    SupportController,
  ],
  providers: [
    CheckoutService,
    CheckoutQuoteService,
    OrderStatusService,
    OrdersService,
    OrderActionsService,
    ActionFollowUp,
    OrderEmails,
    OrderPaymentService,
    InvoicesService,
    OrderCancellationService,
    DeliveryChangeService,
    BuyAgainService,
    ChangeFollowUp,
    CarrierService,
    ParcelTrackingService,
    TrackingNotices,
    ReturnsService,
    AdminReturnsService,
    ReturnNotices,
    SupportService,
    AdminSupportService,
    AfterSalesEmails,
    PlacesService,
    { provide: PlacesSource, useClass: OpenPlzSource },
  ],
  exports: [
    OrdersService,
    OrderActionsService,
    AdminReturnsService,
    AdminSupportService,
    CarrierService,
  ],
})
export class OrdersModule {}
