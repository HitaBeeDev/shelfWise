import { Module } from "@nestjs/common";

import { UsersModule } from "../users/users.module.js";
import { CartController } from "./cart.controller.js";
import { CartService } from "./cart.service.js";
import { CartOwnerResolver } from "./cart-owner.resolver.js";
import { CartStore } from "./cart-store.service.js";
import { CartToWishlist } from "./cart-to-wishlist.service.js";
import { CartView } from "./cart-view.service.js";
import { GuestCartMerger } from "./guest-cart-merge.service.js";
import { PurchasedItems } from "./purchased-items.service.js";

@Module({
  imports: [UsersModule],
  controllers: [CartController],
  providers: [
    CartService,
    CartStore,
    CartView,
    CartToWishlist,
    GuestCartMerger,
    PurchasedItems,
    CartOwnerResolver,
  ],
  exports: [CartService, CartStore, PurchasedItems, CartOwnerResolver],
})
export class CartModule {}
