import { Module } from "@nestjs/common";

import { UsersModule } from "../users/users.module.js";
import { CartController } from "./cart.controller.js";
import { CartService } from "./cart.service.js";
import { CartOwnerResolver } from "./cart-owner.resolver.js";

/**
 * Guest and signed-in carts, merged on sign-in. Prices are always the current ones; nothing is frozen until checkout.
 *
 * "Save for later" lines stay on the cart, out of it; "move to wishlist" (signed in) hands
 * the book to the main wishlist.
 *
 * Contract routes: cart.*.
 */
@Module({
  // WishlistService: "move to wishlist" uses the heart's own rules (CHECKLIST 25.7).
  imports: [UsersModule],
  controllers: [CartController],
  providers: [CartService, CartOwnerResolver],
  exports: [CartService, CartOwnerResolver],
})
export class CartModule {}
