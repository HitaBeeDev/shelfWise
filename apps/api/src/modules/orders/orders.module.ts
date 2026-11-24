import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { PaymentsModule } from "../payments/payments.module.js";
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
import { SpecialOrdersController } from "./special-orders.controller.js";
import { SpecialOrdersService } from "./special-orders.service.js";

/**
 * Checkout (order with frozen line snapshots + VAT, then the Stripe PaymentIntent) and the customer's order history and status. Owns the order status transitions.
 *
 * Special orders (CHECKLIST 25.1): requests for books that aren't in the catalog, answered
 * by staff (admin routes via AdminModule).
 *
 * Contract routes: checkout, orders.*, specialOrders.*.
 */
@Module({
  imports: [CartModule, PaymentsModule],
  controllers: [CheckoutController, OrdersController, SpecialOrdersController],
  providers: [
    CheckoutService,
    OrderStatusService,
    OrdersService,
    OrderActionsService,
    OrderEmails,
    OrderPaymentService,
    SpecialOrdersService,
    PlacesService,
    // Postal code ↔ town at OpenPLZ (CHECKLIST 25.7); tests swap in a fake.
    { provide: PlacesSource, useClass: OpenPlzSource },
  ],
  exports: [OrdersService, OrderActionsService, SpecialOrdersService],
})
export class OrdersModule {}
