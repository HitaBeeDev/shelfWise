import { Injectable, NotFoundException } from "@nestjs/common";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { removePurchased } from "./purchased.js";

export interface PurchasedRemoval {
  lowered: number;
  removed: number;
}

/**
 * After payment, removes exactly the order's books, never clearing the cart: the shopper may
 * have added books in another tab while paying. Idempotent via `cart_items_removed_at` under
 * the order lock.
 */
@Injectable()
export class PurchasedItems {
  constructor(private readonly prisma: PrismaService) {}

  async remove(orderId: string): Promise<PurchasedRemoval | null> {
    return this.prisma.$transaction((tx) => this.removeIn(tx, orderId));
  }

  async removeIn(tx: Prisma.TransactionClient, orderId: string): Promise<PurchasedRemoval | null> {
    const locked = await tx.$queryRaw<{ cartId: string | null; removedAt: Date | null }[]>`
      SELECT cart_id::text AS "cartId", cart_items_removed_at AS "removedAt"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    const order = locked[0];
    if (!order) throw new NotFoundException("No order with that id.");
    if (order.removedAt) return null;
    const markDone = () =>
      tx.order.update({
        where: { id: orderId },
        data: { cartItemsRemovedAt: new Date() },
        select: { id: true },
      });
    if (!order.cartId) {
      await markDone(); // the cart is gone
      return null;
    }
    await tx.$queryRaw`SELECT id FROM carts WHERE id = ${order.cartId}::uuid FOR UPDATE`;
    const [lines, purchased] = await Promise.all([
      tx.cartItem.findMany({
        where: { cartId: order.cartId, savedAt: null },
        select: { id: true, productId: true, quantity: true },
      }),
      tx.orderItem.findMany({
        where: { orderId },
        select: { productId: true, quantity: true },
      }),
    ]);
    const { lower, remove } = removePurchased(lines, purchased);
    for (const { id, quantity } of lower) {
      await tx.cartItem.update({ where: { id }, data: { quantity }, select: { id: true } });
    }
    if (remove.length > 0) await tx.cartItem.deleteMany({ where: { id: { in: remove } } });
    await tx.cart.update({
      where: { id: order.cartId },
      data: { updatedAt: new Date() },
      select: { id: true },
    });
    await markDone();
    return { lowered: lower.length, removed: remove.length };
  }
}
