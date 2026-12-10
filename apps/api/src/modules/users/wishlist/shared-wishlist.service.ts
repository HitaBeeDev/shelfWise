import { Injectable, NotFoundException } from "@nestjs/common";
import { type SharedWishlist, shareTokenSchema } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { NOT_SHARED } from "./wishlist-errors.js";
import { listSelect, toList } from "./wishlist-view.js";

/** A wishlist read by its share link. */
@Injectable()
export class SharedWishlists {
  constructor(private readonly prisma: PrismaService) {}

  /** A bad or revoked token is the same 404. */
  async byToken(token: string): Promise<SharedWishlist> {
    const row = await this.find(token, { ...listSelect, user: { select: { name: true } } });
    const list = toList(row);
    return {
      name: list.name,
      // The link may travel further than the owner meant.
      owner: row.user.name.trim().split(/\s+/)[0] || "A reader",
      items: list.items,
    };
  }

  /** The list's id and owner, for buyers' marks. */
  listOf(token: string): Promise<{ id: string; userId: string }> {
    return this.find(token, { id: true, userId: true });
  }

  private async find<S extends Prisma.WishlistSelect>(token: string, select: S) {
    const row = shareTokenSchema.safeParse(token).success
      ? await this.prisma.wishlist.findUnique({ where: { shareToken: token }, select })
      : null;
    if (!row) throw new NotFoundException(NOT_SHARED);
    return row;
  }
}
