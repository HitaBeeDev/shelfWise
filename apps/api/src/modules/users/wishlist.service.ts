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
import { entryFormats } from "../products/best-format.js";
import { summarySelect, toSummary } from "../products/product-summary.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_BOOK = "No book with that id.";
const NO_LIST = "No wishlist with that id.";
export const WISHLIST_FULL = `Your wishlists are full (${WISHLIST_MAX} books). Remove some first.`;
export const TOO_MANY_LISTS = `You have ${WISHLISTS_MAX} wishlists already. Delete one first.`;
export const NAME_TAKEN = "You already have a wishlist with that name.";
export const MAIN_LIST = "Your main wishlist can't be deleted. Rename it instead.";
export const DEFAULT_NAME = "Wishlist";

/** The formats an any-format entry can stand for: the title's active editions. */
const siblingSelect = {
  ...summarySelect,
  isbn: true,
  outOfPrint: true,
} satisfies Prisma.ProductSelect;

const listSelect = {
  id: true,
  name: true,
  isDefault: true,
  shareToken: true,
  notify: true,
  items: {
    where: { product: { isActive: true } },
    orderBy: [{ addedAt: "desc" }, { productId: "asc" }],
    select: {
      productId: true,
      addedAt: true,
      note: true,
      anyFormat: true,
      product: {
        select: {
          ...summarySelect,
          work: { select: { editions: { where: { isActive: true }, select: siblingSelect } } },
        },
      },
    },
  },
} satisfies Prisma.WishlistSelect;

type ListRow = Prisma.WishlistGetPayload<{ select: typeof listSelect }>;

const toList = (row: ListRow): WishlistList => ({
  id: row.id,
  name: row.name,
  isDefault: row.isDefault,
  shareToken: row.shareToken,
  notify: row.notify,
  items: row.items.map((item) => {
    const { work, ...saved } = item.product;
    if (!item.anyFormat) {
      return {
        productId: item.productId,
        addedAt: item.addedAt.toISOString(),
        note: item.note,
        anyFormat: false,
        book: toSummary(saved),
        formats: [],
      };
    }
    // Any format = the title's formats in the saved edition's language.
    const { shown: best, options } = entryFormats(saved, work.editions, true);
    return {
      productId: item.productId,
      addedAt: item.addedAt.toISOString(),
      note: item.note,
      anyFormat: true,
      book: toSummary(best),
      formats: options.map((e) => {
        const summary = toSummary(e); // language and format as the contract types them
        return {
          id: summary.id,
          slug: summary.slug,
          isbn: e.isbn,
          format: summary.format,
          language: summary.language,
          priceCents: summary.priceCents,
          stock: summary.stock,
          outOfPrint: e.outOfPrint,
        };
      }),
    };
  }),
});

/** What `entryFormats` needs of an edition. */
const formatFields = {
  id: true,
  stock: true,
  priceCents: true,
  format: true,
  language: true,
} satisfies Prisma.ProductSelect;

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

  /** The heart (or the book page's "Save"): onto the main list (made on first use). */
  async add(userId: string, productId: string, anyFormat?: boolean): Promise<void> {
    await this.assertBook(productId);
    const listId = await this.mainList(userId);
    await this.putItem(userId, listId, productId, undefined, anyFormat);
  }

  /**
   * The heart, again: off every list, this edition and any any-format entry of its title
   * in its language (the heart showed filled because of either).
   */
  async remove(userId: string, productId: string): Promise<void> {
    if (!UUID.test(productId)) return;
    const title = await this.titleOf(productId);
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
        notify: input.notify,
      },
      select: listSelect,
    });
    // Emails on: start from today's prices and stock, so nothing old is reported.
    if (input.notify) await this.baseline(listId);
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
    await this.putItem(userId, listId, input.productId, storedNote(input.note), input.anyFormat);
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
          select: { note: true, addedAt: true, anyFormat: true },
        })
      : null;
    if (!item) throw new NotFoundException("That book isn't on this wishlist.");
    const note = storedNote(input.note);
    if (note !== undefined || input.anyFormat !== undefined) {
      await this.prisma.wishlistItem.update({
        where: { wishlistId_productId: { wishlistId: listId, productId } },
        data: { note, anyFormat: input.anyFormat },
        select: { productId: true },
      });
      if (input.anyFormat) await this.collapse(listId, productId);
      if (input.anyFormat !== undefined) await this.baseline(listId, productId);
    }
    if (input.moveTo === undefined || input.moveTo === listId) return;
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
          data: {
            wishlistId: target,
            productId,
            note: moved,
            addedAt: item.addedAt,
            anyFormat: input.anyFormat ?? item.anyFormat,
          },
          select: { productId: true },
        });
      }
      await tx.wishlistItem.delete({
        where: { wishlistId_productId: { wishlistId: listId, productId } },
        select: { productId: true },
      });
    });
    await this.collapse(target, productId);
    await this.baseline(target, productId);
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

  /**
   * Puts an edition on a list. Already there: the note (if given) and "any format" (if
   * asked) change. The list has the title in any format already: that entry counts, it
   * takes the note. Then `collapse` keeps one entry per title when any format is on.
   */
  private async putItem(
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
      if (anyFormat) {
        await this.collapse(listId, productId);
        await this.baseline(listId, productId);
      }
      return;
    }
    const title = await this.titleOf(productId);
    const covering = title
      ? await this.prisma.wishlistItem.findFirst({
          where: {
            wishlistId: listId,
            anyFormat: true,
            product: { workId: title.workId, language: title.language },
          },
          select: { productId: true },
        })
      : null;
    if (covering) {
      if (note !== undefined) {
        await this.prisma.wishlistItem.update({
          where: { wishlistId_productId: { wishlistId: listId, productId: covering.productId } },
          data: { note },
          select: { productId: true },
        });
      }
      return;
    }
    const total = await this.prisma.wishlistItem.count({ where: { wishlist: { userId } } });
    if (total >= WISHLIST_MAX) throw new ConflictException(WISHLIST_FULL);
    // Two tabs adding at once: the second insert hits the primary key, which is fine.
    await this.prisma.wishlistItem.createMany({
      data: [{ wishlistId: listId, productId, note: note ?? null, anyFormat: anyFormat ?? false }],
      skipDuplicates: true,
    });
    if (anyFormat) await this.collapse(listId, productId);
    await this.baseline(listId, productId);
  }

  /**
   * Restock / price emails (CHECKLIST 25.6) compare against what the owner last saw: sets
   * each entry's `lastPriceCents` to the price shown now and `awaitingRestock` to "not
   * buyable now", for the whole list or for the entries of one edition's title.
   */
  private async baseline(listId: string, productId?: string): Promise<void> {
    const title = productId ? await this.titleOf(productId) : null;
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

  /**
   * ★ One entry per title once any format is on (CHECKLIST 25.6): if the list has an
   * any-format entry for this edition's title and language, the other entries of that
   * title fold into it (the oldest any-format entry stays, with the first note found).
   */
  private async collapse(listId: string, productId: string): Promise<void> {
    const title = await this.titleOf(productId);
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
      // A buyer's "bought" mark on a folded entry moves to the one that stays (unless it
      // has its own), so the title still shows as bought on the shared page.
      const folded = entries.filter((e) => e !== keep).map((e) => e.productId);
      const kept = await tx.giftClaim.findUnique({
        where: { wishlistId_productId: { wishlistId: listId, productId: keep.productId } },
        select: { productId: true },
      });
      if (!kept) {
        const moved = await tx.giftClaim.findFirst({
          where: { wishlistId: listId, productId: { in: folded } },
          orderBy: { claimedAt: "asc" },
          select: { productId: true },
        });
        if (moved) {
          await tx.giftClaim.update({
            where: { wishlistId_productId: { wishlistId: listId, productId: moved.productId } },
            data: { productId: keep.productId },
            select: { productId: true },
          });
        }
      }
      await tx.wishlistItem.deleteMany({
        where: {
          wishlistId: listId,
          productId: { in: folded },
        },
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

  /** An edition's title and language, the scope of "any format". */
  private async titleOf(productId: string) {
    return this.prisma.product.findUnique({
      where: { id: productId },
      select: { workId: true, language: true },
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
