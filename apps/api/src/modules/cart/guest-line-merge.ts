import type { Prisma } from "../../generated/prisma/client.js";
import { mergedQuantity } from "./merge.js";

export const guestLineSelect = {
  productId: true,
  quantity: true,
  seenPriceCents: true,
  isGift: true,
  giftMessage: true,
  savedAt: true,
  product: { select: { stock: true, isActive: true } },
} as const satisfies Prisma.CartItemSelect;

export type GuestLine = Prisma.CartItemGetPayload<{ select: typeof guestLineSelect }>;

export interface UserLine {
  quantity: number;
  isGift: boolean;
  savedAt: Date | null;
}

/** Folds one guest line into the user's cart. */
export async function mergeGuestLine(
  tx: Prisma.TransactionClient,
  userCartId: string,
  line: GuestLine,
  userLine: UserLine | undefined,
): Promise<void> {
  // A guest's saved book joins only if the user has no line for it; a guest's cart line
  // brings a book the user saved back into the cart.
  if (line.savedAt) {
    if (userLine) return;
    await tx.cartItem.create({
      data: {
        cartId: userCartId,
        productId: line.productId,
        quantity: line.quantity,
        seenPriceCents: line.seenPriceCents,
        isGift: line.isGift,
        giftMessage: line.giftMessage,
        savedAt: line.savedAt,
      },
      select: { id: true },
    });
    return;
  }
  const userSaved = userLine?.savedAt != null;
  const quantity = mergedQuantity(
    userSaved ? null : (userLine?.quantity ?? null),
    line.quantity,
    line.product.stock,
    line.product.isActive,
  );
  // The user's own gift options win when both have some.
  const gift =
    line.isGift && !userLine?.isGift && line.product.isActive && line.product.stock > 0
      ? { isGift: true, giftMessage: line.giftMessage }
      : null;
  if (quantity === null && gift === null) return;
  await tx.cartItem.upsert({
    where: { cartId_productId: { cartId: userCartId, productId: line.productId } },
    create: {
      cartId: userCartId,
      productId: line.productId,
      quantity: quantity ?? line.quantity,
      seenPriceCents: line.seenPriceCents,
      isGift: line.isGift,
      giftMessage: line.giftMessage,
    },
    update: {
      ...(quantity === null ? {} : { quantity }),
      ...gift,
      ...(userSaved && quantity !== null && { savedAt: null }),
    },
    select: { id: true },
  });
}
