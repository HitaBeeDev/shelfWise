import { Injectable, NotFoundException } from "@nestjs/common";
import type { OrderStatusResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart.service.js";
import { CartService } from "../cart/cart.service.js";

const NOT_FOUND = "No order with that number.";

/**
 * ★ `GET /orders/:number/status`: what the confirmation page polls after Stripe sends the
 * customer back (CHECKLIST 14.2 "never trust the client redirect"). The browser's
 * `redirect_status` proves nothing; this answer is the order as the signed webhooks left it.
 *
 * Only for the order's owner: the signed-in user it belongs to, or the guest whose cart it
 * was placed from (`orders.cart_id`). Order numbers count up, so anyone else gets the same
 * 404 as for a number that doesn't exist; otherwise every order's status could be read
 * by counting.
 */
@Injectable()
export class OrderStatusService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly carts: CartService,
  ) {}

  async status(owner: CartOwner, number: string): Promise<OrderStatusResponse> {
    const order = await this.prisma.order.findUnique({
      where: { number },
      select: { number: true, status: true, cancelReason: true, userId: true, cartId: true },
    });
    if (!order || !(await this.owns(owner, order))) throw new NotFoundException(NOT_FOUND);
    return { number: order.number, status: order.status, cancelReason: order.cancelReason };
  }

  /** The signed-in owner, or the guest whose cart placed it (also for retry and invoice). */
  async owns(
    owner: CartOwner,
    order: { userId: string | null; cartId: string | null },
  ): Promise<boolean> {
    if (owner.kind === "user" && order.userId === owner.userId) return true;
    if (!order.cartId) return false;
    return (await this.carts.findCartId(owner)) === order.cartId;
  }
}
