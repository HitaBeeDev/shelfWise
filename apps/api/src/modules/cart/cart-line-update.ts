import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { MAX_CART_LINE_QUANTITY, type UpdateCartItemInput } from "@shelfwise/shared";

import { isUuid } from "../../common/uuid.js";
import type { Prisma } from "../../generated/prisma/client.js";
import {
  NO_SUCH_LINE,
  quantityConflict,
  SAVED_LINE,
  SAVED_SOLD_OUT,
  SOLD_OUT,
} from "./cart-errors.js";
import { giftColumns } from "./cart-row.js";

type Tx = Prisma.TransactionClient;

/** Someone else's line is the same 404 as a missing one. */
export async function findCartLine(tx: Tx, cartId: string, itemId: string) {
  const line = isUuid(itemId)
    ? await tx.cartItem.findFirst({
        where: { id: itemId, cartId },
        select: {
          id: true,
          quantity: true,
          savedAt: true,
          product: { select: { stock: true, priceCents: true, isActive: true } },
        },
      })
    : null;
  if (!line) throw new NotFoundException(NO_SUCH_LINE);
  return line;
}

type CartLine = Awaited<ReturnType<typeof findCartLine>>;

/**
 * Unlike adding, too many is a 409 with a field error: the shopper typed that number and
 * should see why it wasn't taken.
 */
export async function applyLineUpdate(
  tx: Tx,
  line: CartLine,
  input: UpdateCartItemInput,
): Promise<void> {
  const { product } = line;
  const gift = input.gift === undefined ? {} : giftColumns(input.gift);
  const save = (data: Prisma.CartItemUpdateInput) =>
    tx.cartItem.update({ where: { id: line.id }, data, select: { id: true } });
  if (input.savedForLater === true) {
    await save({
      savedAt: line.savedAt ?? new Date(),
      seenPriceCents: line.savedAt ? undefined : product.priceCents,
      quantityReduced: false,
      ...gift,
    });
    return;
  }
  if (input.savedForLater === false && line.savedAt) {
    if (!product.isActive || product.stock <= 0) throw new ConflictException(SAVED_SOLD_OUT);
    const quantity = Math.min(
      input.quantity ?? line.quantity,
      product.stock,
      MAX_CART_LINE_QUANTITY,
    );
    await save({
      savedAt: null,
      quantity,
      seenPriceCents: product.priceCents,
      quantityReduced: false,
      ...gift,
    });
    return;
  }
  if (line.savedAt && input.quantity !== undefined) throw new BadRequestException(SAVED_LINE);
  if (input.quantity === undefined) {
    await save(gift);
    return;
  }
  if (!product.isActive || product.stock <= 0) throw quantityConflict(SOLD_OUT);
  if (input.quantity > product.stock) {
    throw quantityConflict(`Only ${product.stock} left in stock.`);
  }
  await save({
    quantity: input.quantity,
    seenPriceCents: product.priceCents,
    quantityReduced: false,
    ...gift,
  });
}
