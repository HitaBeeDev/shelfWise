import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { type Wishlist, WISHLIST_MAX } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_BOOK = "No book with that id.";
export const WISHLIST_FULL = `Your wishlist is full (${WISHLIST_MAX} books). Remove some first.`;

/**
 * ★ The wishlist (CHECKLIST 25.6, the core): one list per account, per edition, so it
 * shows that format's price and stock. Adding and removing are idempotent, so a double
 * click or a retry can't fail or duplicate. Withdrawn books stay stored (they may come
 * back) but aren't listed or addable.
 */
@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<Wishlist> {
    const rows = await this.prisma.wishlistItem.findMany({
      where: { userId, product: { isActive: true } },
      orderBy: [{ addedAt: "desc" }, { productId: "asc" }],
      select: { addedAt: true, product: { select: summarySelect } },
    });
    return {
      items: rows.map((row) => ({
        addedAt: row.addedAt.toISOString(),
        book: toSummary(row.product),
      })),
    };
  }

  async add(userId: string, productId: string): Promise<void> {
    if (!UUID.test(productId)) throw new NotFoundException(NO_BOOK);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true },
    });
    if (!product) throw new NotFoundException(NO_BOOK);
    const already = await this.prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } },
      select: { productId: true },
    });
    if (already) return;
    if ((await this.prisma.wishlistItem.count({ where: { userId } })) >= WISHLIST_MAX) {
      throw new ConflictException(WISHLIST_FULL);
    }
    // Two tabs adding at once: the second insert hits the primary key, which is fine.
    await this.prisma.wishlistItem.createMany({
      data: [{ userId, productId }],
      skipDuplicates: true,
    });
  }

  async remove(userId: string, productId: string): Promise<void> {
    if (!UUID.test(productId)) return;
    await this.prisma.wishlistItem.deleteMany({ where: { userId, productId } });
  }
}
