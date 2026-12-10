import { BadRequestException, ConflictException } from "@nestjs/common";

import type { Prisma } from "../../../generated/prisma/client.js";
import { checkoutLines } from "./checkout-lines.js";

export const EMPTY_CART = "Your cart is empty.";

/**
 * Locks the cart row, so nothing can be added or removed between reading and ordering,
 * and prices its lines from the books as they are now.
 */
export async function lockedCheckoutLines(tx: Prisma.TransactionClient, cartId: string) {
  await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cartId}::uuid FOR UPDATE`;
  const lines = await tx.cartItem.findMany({
    where: { cartId, savedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      quantity: true,
      isGift: true,
      giftMessage: true,
      product: {
        select: {
          id: true,
          title: true,
          authorNames: true,
          format: true,
          isbn: true,
          priceCents: true,
          stock: true,
          isActive: true,
        },
      },
    },
  });
  const priced = checkoutLines(lines);
  if (!priced.ok) {
    if (priced.problem === "EMPTY") throw new BadRequestException(EMPTY_CART);
    throw new ConflictException(
      priced.problem === "SOLD_OUT"
        ? `Sold out: ${priced.titles.join(", ")}. Remove them from your cart to check out.`
        : `Not enough stock for: ${priced.titles.join(", ")}. Update your cart and try again.`,
    );
  }
  return priced;
}
