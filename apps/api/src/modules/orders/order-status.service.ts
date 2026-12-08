import { Injectable, NotFoundException } from "@nestjs/common";
import type { OrderStatusResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart.service.js";
import { CartService } from "../cart/cart.service.js";

const NOT_FOUND = "No order with that number.";

/**
 * Polled by the confirmation page: the browser's `redirect_status` proves nothing, so this
 * is the order as the signed webhooks left it. Order numbers count up, so non-owners get
 * the same 404 as an unknown number; otherwise every status could be read by counting.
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

  /** The signed-in owner, or the guest whose cart placed it. */
  async owns(
    owner: CartOwner,
    order: { userId: string | null; cartId: string | null },
  ): Promise<boolean> {
    if (owner.kind === "user" && order.userId === owner.userId) return true;
    if (!order.cartId) return false;
    return (await this.carts.findCartId(owner)) === order.cartId;
  }
}
