import { ConflictException, Injectable } from "@nestjs/common";
import { WISHLIST_MAX } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";
import { WishlistBaseline } from "./wishlist-baseline.service.js";
import { WishlistCollapse } from "./wishlist-collapse.service.js";
import { WISHLIST_FULL } from "./wishlist-errors.js";

/** Puts an edition on a list; repeating it is harmless. */
@Injectable()
export class WishlistEntryWriter {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
    private readonly folding: WishlistCollapse,
    private readonly baseline: WishlistBaseline,
  ) {}

  /** An existing any-format entry for the title counts as the entry and takes the note. */
  async put(
    userId: string,
    listId: string,
    productId: string,
    note?: string | null,
    anyFormat?: boolean,
  ): Promise<void> {
    const key = { wishlistId_productId: { wishlistId: listId, productId } };
    const already = await this.prisma.wishlistItem.findUnique({
      where: key,
      select: { note: true },
    });
    if (already) {
      if (note !== undefined || anyFormat) {
        await this.prisma.wishlistItem.update({
          where: key,
          data: { note, ...(anyFormat && { anyFormat: true }) },
          select: { productId: true },
        });
      }
      if (anyFormat) await this.settle(listId, productId);
      return;
    }
    const covering = await this.coveringEntry(listId, productId);
    if (covering) {
      if (note !== undefined) {
        await this.prisma.wishlistItem.update({
          where: { wishlistId_productId: { wishlistId: listId, productId: covering } },
          data: { note },
          select: { productId: true },
        });
      }
      return;
    }
    const total = await this.prisma.wishlistItem.count({ where: { wishlist: { userId } } });
    if (total >= WISHLIST_MAX) throw new ConflictException(WISHLIST_FULL);
    // With two tabs adding at once, the second insert hits the primary key, which is fine.
    await this.prisma.wishlistItem.createMany({
      data: [{ wishlistId: listId, productId, note: note ?? null, anyFormat: anyFormat ?? false }],
      skipDuplicates: true,
    });
    if (anyFormat) await this.folding.collapse(listId, productId);
    await this.baseline.record(listId, productId);
  }

  /** Folds the title's entries and records what the owner sees now. */
  async settle(listId: string, productId: string): Promise<void> {
    await this.folding.collapse(listId, productId);
    await this.baseline.record(listId, productId);
  }

  private async coveringEntry(listId: string, productId: string): Promise<string | null> {
    const title = await this.access.titleOf(productId);
    if (!title) return null;
    const entry = await this.prisma.wishlistItem.findFirst({
      where: {
        wishlistId: listId,
        anyFormat: true,
        product: { workId: title.workId, language: title.language },
      },
      select: { productId: true },
    });
    return entry?.productId ?? null;
  }
}
