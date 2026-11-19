import { Injectable } from "@nestjs/common";
import {
  RECENTLY_VIEWED_MAX,
  type RecentlyViewedState,
  type UpdateRecentlyViewedInput,
} from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * ★ Recently viewed books of a signed-in reader (CHECKLIST 25.2), so the list follows
 * them across devices. **Opt-in** (User.rememberViews): nothing is written while it's
 * off, and switching it off deletes the list. Newest `RECENTLY_VIEWED_MAX` kept; opening
 * a book again moves it to the front. Guests keep the same list in their browser only.
 */
@Injectable()
export class RecentlyViewedService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<RecentlyViewedState> {
    const [user, rows] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { rememberViews: true },
      }),
      this.prisma.recentlyViewed.findMany({
        where: { userId },
        orderBy: [{ viewedAt: "desc" }, { productId: "asc" }],
        take: RECENTLY_VIEWED_MAX,
        select: { productId: true },
      }),
    ]);
    return { remembering: user.rememberViews, productIds: rows.map((r) => r.productId) };
  }

  /**
   * The switch first (off deletes everything), then `add` (newest first) to the front.
   * Unknown or malformed ids are skipped, not an error: they come from a browser list
   * that may be older than the catalog.
   */
  async update(userId: string, input: UpdateRecentlyViewedInput): Promise<RecentlyViewedState> {
    await this.prisma.$transaction(async (tx) => {
      if (input.remembering !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { rememberViews: input.remembering },
          select: { id: true },
        });
        if (!input.remembering) await tx.recentlyViewed.deleteMany({ where: { userId } });
      }
      const { rememberViews } = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { rememberViews: true },
      });
      const wanted = [...new Set((input.add ?? []).filter((id) => UUID.test(id)))];
      if (!rememberViews || wanted.length === 0) return;

      const known = new Set(
        (await tx.product.findMany({ where: { id: { in: wanted } }, select: { id: true } })).map(
          (p) => p.id,
        ),
      );
      // Newest first: the first id gets the latest time.
      const now = Date.now();
      for (const [i, productId] of wanted.filter((id) => known.has(id)).entries()) {
        const viewedAt = new Date(now - i);
        await tx.recentlyViewed.upsert({
          where: { userId_productId: { userId, productId } },
          create: { userId, productId, viewedAt },
          update: { viewedAt },
          select: { productId: true },
        });
      }
      await tx.$executeRaw(Prisma.sql`
        DELETE FROM recently_viewed
        WHERE user_id = ${userId}::uuid AND product_id NOT IN (
          SELECT product_id FROM recently_viewed WHERE user_id = ${userId}::uuid
          ORDER BY viewed_at DESC, product_id LIMIT ${RECENTLY_VIEWED_MAX}
        )`);
    });
    return this.get(userId);
  }

  /** Forgets the books; the switch stays as it is. */
  async clear(userId: string): Promise<void> {
    await this.prisma.recentlyViewed.deleteMany({ where: { userId } });
  }
}
