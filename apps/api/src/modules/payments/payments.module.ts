import { Module } from "@nestjs/common";

/**
 * Stripe: the webhook (signature check, idempotency through StripeEvent), capture and cancel of authorised payments.
 *
 * Contract routes: payments.*.
 */
@Module({})
export class PaymentsModule {}
