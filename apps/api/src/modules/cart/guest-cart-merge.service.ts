import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { hashGuestToken } from "./guest-cookie.js";
import { guestLineSelect, mergeGuestLine } from "./guest-line-merge.js";

/** Merge on sign-in: a guest cart's lines join the user's cart, then the guest cart goes. */
@Injectable()
export class GuestCartMerger {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The guest cart row is locked first, so two requests merging the same cookie can't count
   * its books twice: the second waits, then finds the guest cart gone.
   */
  async merge(userId: string, token: string): Promise<boolean> {
    const hash = hashGuestToken(token);
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM carts WHERE guest_token_hash = ${hash} FOR UPDATE`;
      const guestId = locked[0]?.id;
      if (!guestId) return false;
      const [guestLines, userCart] = await Promise.all([
        tx.cartItem.findMany({
          where: { cartId: guestId },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: guestLineSelect,
        }),
        tx.cart.upsert({
          where: { userId },
          create: { userId },
          update: {},
          select: {
            id: true,
            items: { select: { productId: true, quantity: true, isGift: true, savedAt: true } },
          },
        }),
      ]);
      const userLines = new Map(userCart.items.map((i) => [i.productId, i]));
      for (const line of guestLines) {
        await mergeGuestLine(tx, userCart.id, line, userLines.get(line.productId));
      }
      // An order paid from the guest cart but not yet confirmed takes its books out of the
      // user's cart, where the merge just put them.
      await tx.order.updateMany({
        where: { cartId: guestId, cartItemsRemovedAt: null },
        data: { cartId: userCart.id },
      });
      await tx.cart.delete({ where: { id: guestId }, select: { id: true } });
      await tx.cart.update({
        where: { id: userCart.id },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      return true;
    });
  }
}
