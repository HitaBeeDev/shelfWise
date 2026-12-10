import { randomBytes } from "node:crypto";

import { ConflictException, Injectable } from "@nestjs/common";
import {
  type WishlistList,
  type Wishlists,
  WISHLISTS_MAX,
  type WishlistUpdateInput,
} from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";
import { WishlistBaseline } from "./wishlist-baseline.service.js";
import { MAIN_LIST, NAME_TAKEN, TOO_MANY_LISTS } from "./wishlist-errors.js";
import { listSelect, toList } from "./wishlist-view.js";

/** A reader's named lists. Stopping sharing clears the token, so the old link dies. */
@Injectable()
export class WishlistLists {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WishlistAccess,
    private readonly baseline: WishlistBaseline,
  ) {}

  async lists(userId: string): Promise<Wishlists> {
    const rows = await this.prisma.wishlist.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }, { id: "asc" }],
      select: listSelect,
    });
    return { lists: rows.map(toList) };
  }

  async create(userId: string, name: string): Promise<WishlistList> {
    // So a new account's first named list isn't its main one.
    await this.access.mainList(userId);
    if ((await this.prisma.wishlist.count({ where: { userId } })) >= WISHLISTS_MAX) {
      throw new ConflictException(TOO_MANY_LISTS);
    }
    await this.assertNameFree(userId, name);
    return toList(
      await this.prisma.wishlist.create({ data: { userId, name }, select: listSelect }),
    );
  }

  async update(userId: string, listId: string, input: WishlistUpdateInput): Promise<WishlistList> {
    await this.access.ownList(userId, listId);
    if (input.name !== undefined) await this.assertNameFree(userId, input.name, listId);
    const row = await this.prisma.wishlist.update({
      where: { id: listId },
      data: {
        name: input.name,
        ...(input.shared === true && { shareToken: randomBytes(24).toString("base64url") }),
        ...(input.shared === false && { shareToken: null }),
        notify: input.notify,
      },
      select: listSelect,
    });
    // Start from today's prices and stock so nothing old is reported.
    if (input.notify) await this.baseline.record(listId);
    return toList(row);
  }

  async delete(userId: string, listId: string): Promise<void> {
    if (!isUuid(listId)) return;
    const list = await this.prisma.wishlist.findFirst({
      where: { id: listId, userId },
      select: { isDefault: true },
    });
    if (!list) return;
    if (list.isDefault) throw new ConflictException(MAIN_LIST);
    await this.prisma.wishlist.delete({ where: { id: listId }, select: { id: true } });
  }

  private async assertNameFree(userId: string, name: string, exceptId?: string): Promise<void> {
    const clash = await this.prisma.wishlist.findFirst({
      where: {
        userId,
        name: { equals: name.trim(), mode: "insensitive" },
        ...(exceptId && { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (clash) throw new ConflictException(NAME_TAKEN);
  }
}
