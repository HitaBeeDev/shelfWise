import type { Prisma } from "../../../generated/prisma/client.js";

export interface MovedEntry {
  productId: string;
  note: string | null;
  addedAt: Date;
  anyFormat: boolean;
}

/**
 * Moving onto a list that has the book merges the entries; the existing one takes this note
 * when it has none.
 */
export async function moveEntry(
  tx: Prisma.TransactionClient,
  fromListId: string,
  toListId: string,
  entry: MovedEntry,
): Promise<void> {
  const { productId } = entry;
  const target = { wishlistId_productId: { wishlistId: toListId, productId } };
  const there = await tx.wishlistItem.findUnique({ where: target, select: { note: true } });
  if (!there) {
    await tx.wishlistItem.create({
      data: { wishlistId: toListId, ...entry },
      select: { productId: true },
    });
  } else if (there.note === null && entry.note !== null) {
    await tx.wishlistItem.update({
      where: target,
      data: { note: entry.note },
      select: { productId: true },
    });
  }
  await tx.wishlistItem.delete({
    where: { wishlistId_productId: { wishlistId: fromListId, productId } },
    select: { productId: true },
  });
}
