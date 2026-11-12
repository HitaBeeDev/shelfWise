import { Module } from "@nestjs/common";

import { CartModule } from "../cart/cart.module.js";
import { PaymentsModule } from "../payments/payments.module.js";
import { CheckoutController } from "./checkout.controller.js";
import { CheckoutService } from "./checkout.service.js";

/**
 * Checkout (order with frozen line snapshots + VAT, then the Stripe PaymentIntent) and the customer's order history and status. Owns the order status transitions.
 *
 * Contract routes: checkout, orders.*.
 */
@Module({
  imports: [CartModule, PaymentsModule],
  controllers: [CheckoutController],
  providers: [CheckoutService],
})
export class OrdersModule {}
