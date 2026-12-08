import { Module } from "@nestjs/common";

import { UsersModule } from "../users/users.module.js";
import { CartController } from "./cart.controller.js";
import { CartService } from "./cart.service.js";
import { CartOwnerResolver } from "./cart-owner.resolver.js";

@Module({
  imports: [UsersModule],
  controllers: [CartController],
  providers: [CartService, CartOwnerResolver],
  exports: [CartService, CartOwnerResolver],
})
export class CartModule {}
