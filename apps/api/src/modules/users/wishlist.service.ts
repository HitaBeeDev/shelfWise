import { randomBytes } from "node:crypto";

import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  type SharedWishlist,
  shareTokenSchema,
  WISHLIST_MAX,
  type WishlistItemAddInput,
  type WishlistItemUpdateInput,
  type WishlistList,
  type Wishlists,
  WISHLISTS_MAX,
  type WishlistUpdateInput,
} from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_BOOK = "No book with that id.";
const NO_LIST = "No wishlist with that id.";
export const WISHLIST_FULL = `Your wishlists are full (${WISHLIST_MAX} books). Remove some first.`;
export const TOO_MANY_LISTS = `You have ${WISHLISTS_MAX} wishlists already. Delete one first.`;
export const NAME_TAKEN = "You already have a wishlist with that name.";
export const MAIN_LIST = "Your main wishlist can't be deleted. Rename it instead.";
export const DEFAULT_NAME = "Wishlist";

const listSelect = {
  id: true,
  name: true,
  isDefault: true,
  shareToken: true,
  items: {
    where: { product: { isActive: true } },
    orderBy: [{ addedAt: "desc" }, { productId: "asc" }],
    select: { addedAt: true, note: true, product: { select: summarySelect } },
  },
} satisfies Prisma.WishlistSelect;

type ListRow = Prisma.WishlistGetPayload<{ select: typeof listSelect }>;

const toList = (row: ListRow): WishlistList => ({
  id: row.id,
  name: row.name,
  isDefault: row.isDefault,
  shareToken: row.shareToken,
  items: row.items.map((item) => ({
    addedAt: item.addedAt.toISOString(),
    note: item.note,
    book: toSummary(item.product),
  })),
});

/** A note as stored: trimmed, "" means none. */
const storedNote = (note: string | undefined) => (note === undefined ? undefined : note || null);

/**
 * ★ Wishlists (CHECKLIST 25.6). Every account gets a main list the first time it saves a
 * book (the heart saves there); named lists are optional, 20 at most, 500 entries across
 * all of them. Adding and removing are idempotent, so a double click or a retry can't
 * fail or duplicate. Withdrawn books stay stored (they may come back) but aren't listed.
 *
 * Sharing gives a list a random token: `/wishlists/<token>` shows it to anyone with the
 * link, with the owner's first name only. Stopping clears the token, so the old link
 * dies; sharing again makes a new one. Every query here is scoped to the owner, so one
 * reader can't touch another's list by guessing an id.
 */
@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async lists(userId: string): Promise<Wishlists> {
    const rows = await this.prisma.wishlist.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }, { id: "asc" }],
      select: listSelect,
    });
    return { lists: rows.map(toList) };
  }

  /** The heart: onto the main list (made on first use). */
  async add(userId: string, productId: string): Promise<void> {
    await this.assertBook(productId);
    const listId = await this.mainList(userId);
    await this.putItem(userId, listId, productId);
  }

  /** The heart, again: off every list. */
  async remove(userId: string, productId: string): Promise<void> {
    if (!UUID.test(productId)) return;
    await this.prisma.wishlistItem.deleteMany({ where: { productId, wishlist: { userId } } });
  }

  async create(userId: string, name: string): Promise<WishlistList> {
    // The main list comes first, so a new account's first named list isn't its main one.
    await this.mainList(userId);
    if ((await this.prisma.wishlist.count({ where: { userId } })) >= WISHLISTS_MAX) {
      throw new ConflictException(TOO_MANY_LISTS);
    }
    await this.assertNameFree(userId, name);
    const row = await this.prisma.wishlist.create({
      data: { userId, name },
      select: listSelect,
    });
    return toList(row);
  }

  async update(userId: string, listId: string, input: WishlistUpdateInput): Promise<WishlistList> {
    await this.ownList(userId, listId);
    if (input.name !== undefined) await this.assertNameFree(userId, input.name, listId);
    const row = await this.prisma.wishlist.update({
      where: { id: listId },
      data: {
        name: input.name,
        ...(input.shared === true && { shareToken: randomBytes(24).toString("base64url") }),
        ...(input.shared === false && { shareToken: null }),
      },
      select: listSelect,
    });
    return toList(row);
  }

  async delete(userId: string, listId: string): Promise<void> {
    if (!UUID.test(listId)) return;
    const list = await this.prisma.wishlist.findFirst({
      where: { id: listId, userId },
      select: { isDefault: true },
    });
    if (!list) return;
    if (list.isDefault) throw new ConflictException(MAIN_LIST);
    await this.prisma.wishlist.delete({ where: { id: listId }, select: { id: true } }); // entries cascade
  }

  async addItem(userId: string, listId: string, input: WishlistItemAddInput): Promise<void> {
    await this.ownList(userId, listId);
    await this.assertBook(input.productId);
    await this.putItem(userId, listId, input.productId, storedNote(input.note));
  }

  async updateItem(
    userId: string,
    listId: string,
    productId: string,
    input: WishlistItemUpdateInput,
  ): Promise<void> {
    await this.ownList(userId, listId);
    const item = UUID.test(productId)
      ? await this.prisma.wishlistItem.findUnique({
          where: { wishlistId_productId: { wishlistId: listId, productId } },
          select: { note: true, addedAt: true },
        })
      : null;
    if (!item) throw new NotFoundException("That book isn't on this wishlist.");
    const note = storedNote(input.note);
    if (input.moveTo === undefined || input.moveTo === listId) {
      if (note !== undefined) {
        await this.prisma.wishlistItem.update({
          where: { wishlistId_productId: { wishlistId: listId, productId } },
          data: { note },
          select: { productId: true },
        });
      }
      return;
    }
    const target = input.moveTo;
    await this.ownList(userId, target);
    // Moving onto a list that has the book already merges the two: the entry there stays,
    // and takes this note when it has none.
    await this.prisma.$transaction(async (tx) => {
      const there = await tx.wishlistItem.findUnique({
        where: { wishlistId_productId: { wishlistId: target, productId } },
        select: { note: true },
      });
      const moved = note === undefined ? item.note : note;
      if (there) {
        if (there.note === null && moved !== null) {
          await tx.wishlistItem.update({
            where: { wishlistId_productId: { wishlistId: target, productId } },
            data: { note: moved },
            select: { productId: true },
          });
        }
      } else {
        await tx.wishlistItem.create({
          data: { wishlistId: target, productId, note: moved, addedAt: item.addedAt },
          select: { productId: true },
        });
      }
      await tx.wishlistItem.delete({
        where: { wishlistId_productId: { wishlistId: listId, productId } },
        select: { productId: true },
      });
    });
  }

  async removeItem(userId: string, listId: string, productId: string): Promise<void> {
    if (!UUID.test(listId) || !UUID.test(productId)) return;
    await this.prisma.wishlistItem.deleteMany({
      where: { wishlistId: listId, productId, wishlist: { userId } },
    });
  }

  /** A shared list by its link; a bad or revoked token is the same 404. */
  async shared(token: string): Promise<SharedWishlist> {
    const row = shareTokenSchema.safeParse(token).success
      ? await this.prisma.wishlist.findUnique({
          where: { shareToken: token },
          select: { ...listSelect, user: { select: { name: true } } },
        })
      : null;
    if (!row) throw new NotFoundException("This wishlist isn't shared, or the link has changed.");
    const list = toList(row);
    return {
      name: list.name,
      // First name only: the link may travel further than the owner meant.
      owner: row.user.name.trim().split(/\s+/)[0] || "A reader",
      items: list.items,
    };
  }

  /* ── helpers ─────────────────────────────────────────────────────────── */

  /** The account's main list id, made on first use (two requests at once make one). */
  private async mainList(userId: string): Promise<string> {
    const existing = await this.prisma.wishlist.findFirst({
      where: { userId, isDefault: true },
      select: { id: true },
    });
    if (existing) return existing.id;
    // ON CONFLICT: the partial unique index (one main list per account) settles a race.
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

  private async putItem(
    userId: string,
    listId: string,
    productId: string,
    note?: string | null,
  ): Promise<void> {
    const key = { wishlistId_productId: { wishlistId: listId, productId } };
    const already = await this.prisma.wishlistItem.findUnique({
      where: key,
      select: { note: true },
    });
    if (already) {
      if (note !== undefined)
        await this.prisma.wishlistItem.update({
          where: key,
          data: { note },
          select: { productId: true },
        });
      return;
    }
    const total = await this.prisma.wishlistItem.count({ where: { wishlist: { userId } } });
    if (total >= WISHLIST_MAX) throw new ConflictException(WISHLIST_FULL);
    // Two tabs adding at once: the second insert hits the primary key, which is fine.
    await this.prisma.wishlistItem.createMany({
      data: [{ wishlistId: listId, productId, note: note ?? null }],
      skipDuplicates: true,
    });
  }

  private async ownList(userId: string, listId: string): Promise<void> {
    const list = UUID.test(listId)
      ? await this.prisma.wishlist.findFirst({
          where: { id: listId, userId },
          select: { id: true },
        })
      : null;
    if (!list) throw new NotFoundException(NO_LIST);
  }

  private async assertBook(productId: string): Promise<void> {
    if (!UUID.test(productId)) throw new NotFoundException(NO_BOOK);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true },
    });
    if (!product) throw new NotFoundException(NO_BOOK);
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
