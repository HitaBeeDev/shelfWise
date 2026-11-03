import { Module } from "@nestjs/common";

/**
 * Checkout (order with frozen line snapshots + VAT, then the Stripe PaymentIntent) and the customer's order history and status. Owns the order status transitions.
 *
 * Contract routes: checkout, orders.*.
 */
@Module({})
export class OrdersModule {}
