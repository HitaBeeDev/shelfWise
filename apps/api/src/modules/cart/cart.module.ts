import { Module } from "@nestjs/common";

/**
 * Guest and signed-in carts, merged on sign-in. Prices are always the current ones; nothing is frozen until checkout.
 *
 * Contract routes: cart.*.
 */
@Module({})
export class CartModule {}
