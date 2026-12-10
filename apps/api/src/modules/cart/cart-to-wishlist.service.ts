import { Injectable, NotFoundException } from "@nestjs/common";

import { isUuid } from "../../common/uuid.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { WishlistService } from "../users/wishlist/wishlist.service.js";
import { NO_SUCH_LINE } from "./cart-errors.js";
import type { CartResult } from "./cart-row.js";
import { CartStore } from "./cart-store.service.js";
import { CartView } from "./cart-view.service.js";

/** "Move to wishlist", signed-in only: the wishlist belongs to an account. */
@Injectable()
export class CartToWishlist {
  constructor(
    private readonly prisma: PrismaService,
    private readonly store: CartStore,
    private readonly view: CartView,
    private readonly wishlist: WishlistService,
  ) {}

  /** Saves before removing, so a failure leaves the line where it was. */
  async move(userId: string, itemId: string): Promise<CartResult> {
    const { cart, issuedToken } = await this.store.resolve({ kind: "user", userId });
    const line = isUuid(itemId)
      ? await this.prisma.cartItem.findFirst({
          where: { id: itemId, cartId: cart.id },
          select: { id: true, productId: true },
        })
      : null;
    if (!line) throw new NotFoundException(NO_SUCH_LINE);
    await this.wishlist.add(userId, line.productId);
    await this.store.write(cart.id, async (tx) => {
      await tx.cartItem.deleteMany({ where: { id: line.id, cartId: cart.id } });
    });
    return { cart: await this.view.toCart(await this.store.load(cart.id)), issuedToken };
  }
}
