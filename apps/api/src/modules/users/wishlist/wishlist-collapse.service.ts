import { Injectable } from "@nestjs/common";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";

type Tx = Prisma.TransactionClient;

/** Once any format is on, the title's other entries fold into the oldest any-format one. */
@Injectable()
export class WishlistCollapse {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
  ) {}

  async collapse(listId: string, productId: string): Promise<void> {
    const title = await this.access.titleOf(productId);
    if (!title) return;
    await this.prisma.$transaction(async (tx) => {
      const entries = await tx.wishlistItem.findMany({
        where: { wishlistId: listId, product: { workId: title.workId, language: title.language } },
        orderBy: [{ addedAt: "asc" }, { productId: "asc" }],
        select: { productId: true, note: true, anyFormat: true },
      });
      const keep = entries.find((e) => e.anyFormat);
      if (!keep || entries.length < 2) return;
      const note = keep.note ?? entries.find((e) => e.note !== null)?.note ?? null;
      const folded = entries.filter((e) => e !== keep).map((e) => e.productId);
      await moveGiftClaim(tx, listId, keep.productId, folded);
      await tx.wishlistItem.deleteMany({
        where: { wishlistId: listId, productId: { in: folded } },
      });
      if (note !== keep.note) {
        await tx.wishlistItem.update({
          where: { wishlistId_productId: { wishlistId: listId, productId: keep.productId } },
          data: { note },
          select: { productId: true },
        });
      }
    });
  }
}

/**
 * A buyer's "bought" mark on a folded entry moves to the one that stays, so the title still
 * shows as bought on the shared page.
 */
async function moveGiftClaim(
  tx: Tx,
  listId: string,
  keptProductId: string,
  folded: string[],
): Promise<void> {
  const kept = await tx.giftClaim.findUnique({
    where: { wishlistId_productId: { wishlistId: listId, productId: keptProductId } },
    select: { productId: true },
  });
  if (kept) return;
  const moved = await tx.giftClaim.findFirst({
    where: { wishlistId: listId, productId: { in: folded } },
    orderBy: { claimedAt: "asc" },
    select: { productId: true },
  });
  if (!moved) return;
  await tx.giftClaim.update({
    where: { wishlistId_productId: { wishlistId: listId, productId: moved.productId } },
    data: { productId: keptProductId },
    select: { productId: true },
  });
}
