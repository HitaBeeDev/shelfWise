import { Injectable, NotFoundException } from "@nestjs/common";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { DEFAULT_NAME, NO_BOOK, NO_LIST } from "./wishlist-errors.js";

/** Lookups every wishlist operation starts from: whose list, which book, which title. */
@Injectable()
export class WishlistAccess {
  constructor(private readonly prisma: PrismaService) {}

  /** Made on first use; concurrent requests still make one. */
  async mainList(userId: string): Promise<string> {
    const existing = await this.prisma.wishlist.findFirst({
      where: { userId, isDefault: true },
      select: { id: true },
    });
    if (existing) return existing.id;
    // The partial unique index (one main list per account) settles a race.
    await this.prisma.$executeRaw`
      INSERT INTO wishlists (id, user_id, name, is_default, updated_at)
      VALUES (gen_random_uuid(), ${userId}::uuid, ${DEFAULT_NAME}, true, now())
      ON CONFLICT DO NOTHING`;
    const row = await this.prisma.wishlist.findFirstOrThrow({
      where: { userId, isDefault: true },
      select: { id: true },
    });
    return row.id;
  }

  /** Someone else's list is the same 404 as a missing one. */
  async ownList(userId: string, listId: string): Promise<void> {
    const list = isUuid(listId)
      ? await this.prisma.wishlist.findFirst({
          where: { id: listId, userId },
          select: { id: true },
        })
      : null;
    if (!list) throw new NotFoundException(NO_LIST);
  }

  async assertBook(productId: string): Promise<void> {
    if (!isUuid(productId)) throw new NotFoundException(NO_BOOK);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true },
    });
    if (!product) throw new NotFoundException(NO_BOOK);
  }

  /** An edition's title and language: the scope of "any format". */
  titleOf(productId: string) {
    return this.prisma.product.findUnique({
      where: { id: productId },
      select: { workId: true, language: true },
    });
  }
}
