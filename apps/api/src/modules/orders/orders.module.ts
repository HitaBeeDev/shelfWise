import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { PaymentsModule } from "../payments/payments.module.js";
import { CheckoutController } from "./checkout.controller.js";
import { CheckoutService } from "./checkout.service.js";
import { OrderActionsService } from "./order-actions.service.js";
import { OrderEmails } from "./order-emails.js";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";

/**
 * Checkout (order with frozen line snapshots + VAT, then the Stripe PaymentIntent) and the customer's order history and status. Owns the order status transitions.
 *
 * Contract routes: checkout, orders.*.
 */
@Module({
  imports: [CartModule, PaymentsModule],
  controllers: [CheckoutController, OrdersController],
  providers: [CheckoutService, OrderStatusService, OrdersService, OrderActionsService, OrderEmails],
  exports: [OrdersService, OrderActionsService],
})
export class OrdersModule {}
