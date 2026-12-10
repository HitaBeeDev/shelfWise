import type { PrismaService } from "../../../prisma/prisma.service.js";
import type { EmailQueue } from "../../../queues/email.queue.js";
import type { WishlistAlertEmailJob } from "../../../queues/email-job.js";
import { entryFormats } from "../../products/best-format.js";
import type { AlertEntry } from "./wishlist-alert-entries.js";

/**
 * Moves one entry on to what its owner now sees, and queues the email that change is worth;
 * 1 when one was queued. Each claim is a conditional UPDATE in the transaction that queues
 * the email, so checks running side by side send it once.
 */
export async function claimEntryChange(
  prisma: PrismaService,
  emails: EmailQueue,
  entry: AlertEntry,
): Promise<number> {
  const { shown, available } = entryFormats(
    entry.product,
    entry.product.work.editions,
    entry.anyFormat,
  );
  const buyable = available && entry.product.isActive;
  const key = { wishlistId: entry.wishlistId, productId: entry.productId };
  const base: Omit<WishlistAlertEmailJob, "wishlistAlert"> = {
    userId: entry.wishlist.userId,
    ...key,
  };
  if (!buyable) {
    if (!entry.awaitingRestock) {
      await prisma.wishlistItem.updateMany({
        where: { ...key, awaitingRestock: false },
        data: { awaitingRestock: true },
      });
    }
    return 0;
  }
  if (entry.awaitingRestock) {
    // Today's price becomes the new baseline.
    return prisma.$transaction(async (tx) => {
      const claimed = await tx.wishlistItem.updateMany({
        where: { ...key, awaitingRestock: true },
        data: { awaitingRestock: false, lastPriceCents: shown.priceCents },
      });
      if (claimed.count === 0) return 0;
      await emails.enqueueWishlistAlerts([{ ...base, wishlistAlert: "restock" }]);
      return 1;
    });
  }
  if (entry.lastPriceCents === null) {
    await prisma.wishlistItem.updateMany({
      where: { ...key, lastPriceCents: null },
      data: { lastPriceCents: shown.priceCents },
    });
    return 0;
  }
  if (entry.lastPriceCents !== shown.priceCents) {
    const from = entry.lastPriceCents;
    return prisma.$transaction(async (tx) => {
      const claimed = await tx.wishlistItem.updateMany({
        where: { ...key, lastPriceCents: from },
        data: { lastPriceCents: shown.priceCents },
      });
      if (claimed.count === 0) return 0;
      await emails.enqueueWishlistAlerts([
        { ...base, wishlistAlert: "price", fromCents: from, toCents: shown.priceCents },
      ]);
      return 1;
    });
  }
  return 0;
}
