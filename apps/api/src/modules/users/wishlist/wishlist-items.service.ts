import { Injectable, NotFoundException } from "@nestjs/common";
import type { WishlistItemAddInput, WishlistItemUpdateInput } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";
import { WishlistBaseline } from "./wishlist-baseline.service.js";
import { WishlistEntryWriter } from "./wishlist-entry-writer.service.js";
import { NOT_ON_LIST } from "./wishlist-errors.js";
import { moveEntry } from "./wishlist-move.js";

const storedNote = (note: string | undefined) => (note === undefined ? undefined : note || null);

/** The books on one of the reader's lists: notes, "any format", moving between lists. */
@Injectable()
export class WishlistItems {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
    private readonly entries: WishlistEntryWriter,
    private readonly baseline: WishlistBaseline,
  ) {}

  async add(userId: string, listId: string, input: WishlistItemAddInput): Promise<void> {
    await this.access.ownList(userId, listId);
    await this.access.assertBook(input.productId);
    await this.entries.put(
      userId,
      listId,
      input.productId,
      storedNote(input.note),
      input.anyFormat,
    );
  }

  async update(
    userId: string,
    listId: string,
    productId: string,
    input: WishlistItemUpdateInput,
  ): Promise<void> {
    await this.access.ownList(userId, listId);
    const key = { wishlistId_productId: { wishlistId: listId, productId } };
    const item = isUuid(productId)
      ? await this.prisma.wishlistItem.findUnique({
          where: key,
          select: { note: true, addedAt: true, anyFormat: true },
        })
      : null;
    if (!item) throw new NotFoundException(NOT_ON_LIST);
    const note = storedNote(input.note);
    if (note !== undefined || input.anyFormat !== undefined) {
      await this.prisma.wishlistItem.update({
        where: key,
        data: { note, anyFormat: input.anyFormat },
        select: { productId: true },
      });
      if (input.anyFormat) await this.entries.settle(listId, productId);
      else if (input.anyFormat === false) await this.baseline.record(listId, productId);
    }
    if (input.moveTo === undefined || input.moveTo === listId) return;
    const target = input.moveTo;
    await this.access.ownList(userId, target);
    await this.prisma.$transaction((tx) =>
      moveEntry(tx, listId, target, {
        productId,
        note: note === undefined ? item.note : note,
        addedAt: item.addedAt,
        anyFormat: input.anyFormat ?? item.anyFormat,
      }),
    );
    await this.entries.settle(target, productId);
  }

  async remove(userId: string, listId: string, productId: string): Promise<void> {
    if (!isUuid(listId) || !isUuid(productId)) return;
    await this.prisma.wishlistItem.deleteMany({
      where: { wishlistId: listId, productId, wishlist: { userId } },
    });
  }
}
