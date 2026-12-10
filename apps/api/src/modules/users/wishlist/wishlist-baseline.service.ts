import { Injectable } from "@nestjs/common";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { entryFormats } from "../../products/best-format.js";
import { WishlistAccess } from "./wishlist-access.service.js";

const formatFields = {
  id: true,
  stock: true,
  priceCents: true,
  format: true,
  language: true,
} satisfies Prisma.ProductSelect;

/**
 * Restock and price emails compare against what the owner last saw, so this records what is
 * shown now, for the whole list or one title's entries.
 */
@Injectable()
export class WishlistBaseline {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
  ) {}

  async record(listId: string, productId?: string): Promise<void> {
    const title = productId ? await this.access.titleOf(productId) : null;
    if (productId && !title) return;
    const items = await this.prisma.wishlistItem.findMany({
      where: {
        wishlistId: listId,
        ...(title && { product: { workId: title.workId, language: title.language } }),
      },
      select: {
        productId: true,
        anyFormat: true,
        product: {
          select: {
            ...formatFields,
            isActive: true,
            work: { select: { editions: { where: { isActive: true }, select: formatFields } } },
          },
        },
      },
    });
    for (const item of items) {
      const { shown, available } = entryFormats(
        item.product,
        item.product.work.editions,
        item.anyFormat,
      );
      await this.prisma.wishlistItem.update({
        where: { wishlistId_productId: { wishlistId: listId, productId: item.productId } },
        data: {
          lastPriceCents: shown.priceCents,
          awaitingRestock: !(available && item.product.isActive),
        },
        select: { productId: true },
      });
    }
  }
}
