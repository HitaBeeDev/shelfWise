import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EmailQueue } from "../../queues/email.queue.js";
import { claimEntryChange } from "./wishlist-alerts/wishlist-alert-claims.js";
import { entrySelect } from "./wishlist-alerts/wishlist-alert-entries.js";

/**
 * Each entry remembers what its owner last saw (`awaitingRestock`, `lastPriceCents`).
 * Changes are claimed with conditional UPDATEs in the transaction that queues the email,
 * so one restock or price change is one email even with checks running side by side.
 */
@Injectable()
export class WishlistAlertsService {
  private readonly log = new Logger("WishlistAlerts");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async check(productIds: readonly string[]): Promise<number> {
    const ids = [...new Set(productIds)];
    if (ids.length === 0) return 0;
    const titles = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { workId: true, language: true },
    });
    if (titles.length === 0) return 0;
    const entries = await this.prisma.wishlistItem.findMany({
      where: {
        wishlist: { notify: true },
        OR: [
          { productId: { in: ids } },
          {
            anyFormat: true,
            OR: titles.map((t) => ({ product: { workId: t.workId, language: t.language } })),
          },
        ],
      },
      select: entrySelect,
    });

    let queued = 0;
    for (const entry of entries) queued += await claimEntryChange(this.prisma, this.emails, entry);
    if (queued > 0) this.log.log(`${queued} wishlist alerts queued`);
    return queued;
  }

  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT DISTINCT i.product_id::text AS id
      FROM wishlist_items i JOIN wishlists w ON w.id = i.wishlist_id
      WHERE w.notify`;
    return rows.length === 0 ? 0 : this.check(rows.map((r) => r.id));
  }
}
