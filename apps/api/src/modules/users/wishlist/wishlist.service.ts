import { Injectable } from "@nestjs/common";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";
import { WishlistEntryWriter } from "./wishlist-entry-writer.service.js";

/**
 * The heart on every book card: on the main list, or off every list. Both are idempotent,
 * so a double click or retry can't fail or duplicate.
 */
@Injectable()
export class WishlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
    private readonly entries: WishlistEntryWriter,
  ) {}

  /** The main list is created on first use. */
  async add(userId: string, productId: string, anyFormat?: boolean): Promise<void> {
    await this.access.assertBook(productId);
    const listId = await this.access.mainList(userId);
    await this.entries.put(userId, listId, productId, undefined, anyFormat);
  }

  /**
   * Removes the edition and any any-format entry of its title from every list, since the
   * heart showed filled because of either.
   */
  async remove(userId: string, productId: string): Promise<void> {
    if (!isUuid(productId)) return;
    const title = await this.access.titleOf(productId);
    await this.prisma.wishlistItem.deleteMany({
      where: {
        wishlist: { userId },
        OR: [
          { productId },
          ...(title
            ? [{ anyFormat: true, product: { workId: title.workId, language: title.language } }]
            : []),
        ],
      },
    });
  }
}
