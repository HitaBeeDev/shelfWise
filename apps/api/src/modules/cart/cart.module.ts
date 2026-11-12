import { Module } from "@nestjs/common";

import { CartController } from "./cart.controller.js";
import { CartService } from "./cart.service.js";

/**
 * Guest and signed-in carts, merged on sign-in. Prices are always the current ones; nothing is frozen until checkout.
 *
 * Contract routes: cart.*.
 */
@Module({ controllers: [CartController], providers: [CartService], exports: [CartService] })
export class CartModule {}
