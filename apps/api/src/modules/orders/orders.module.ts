import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { PaymentsModule } from "../payments/payments.module.js";
import { AfterSalesController } from "./after-sales/after-sales.controller.js";
import { AfterSalesEmails } from "./after-sales/after-sales-emails.js";
import { CarrierService } from "./after-sales/carrier.service.js";
import { OrderChangesService } from "./after-sales/order-changes.service.js";
import { ReturnsService } from "./after-sales/returns.service.js";
import { SupportService } from "./after-sales/support.service.js";
import {
  SupportController,
  TrackingController,
} from "./after-sales/tracking-support.controller.js";
import { CheckoutController } from "./checkout.controller.js";
import { CheckoutService } from "./checkout.service.js";
import { OrderActionsService } from "./order-actions.service.js";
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
    OrderStatusService,
    OrdersService,
    OrderActionsService,
    OrderEmails,
    OrderPaymentService,
    OrderChangesService,
    CarrierService,
    ReturnsService,
    SupportService,
    AfterSalesEmails,
    PlacesService,
    { provide: PlacesSource, useClass: OpenPlzSource },
  ],
  exports: [OrdersService, OrderActionsService, ReturnsService, SupportService, CarrierService],
})
export class OrdersModule {}
