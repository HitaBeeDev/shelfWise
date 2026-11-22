import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { EmailJobs, wishlistAlertOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderWishlistAlert } from "../../mail/templates/wishlist-alert.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue, type WishlistAlertEmailJob } from "../../queues/email.queue.js";
import { entryFormats } from "../products/best-format.js";

const formatFields = {
  id: true,
  slug: true,
  title: true,
  authorNames: true,
  stock: true,
  priceCents: true,
  format: true,
  language: true,
} satisfies Prisma.ProductSelect;

/** An entry with what deciding needs: its edition, the title's formats, its list. */
const entrySelect = {
  wishlistId: true,
  productId: true,
  anyFormat: true,
  awaitingRestock: true,
  lastPriceCents: true,
  wishlist: { select: { userId: true, name: true, notify: true } },
  product: {
    select: {
      ...formatFields,
      isActive: true,
      workId: true,
      work: { select: { editions: { where: { isActive: true }, select: formatFields } } },
    },
  },
} satisfies Prisma.WishlistItemSelect;

/**
 * ★ Restock and list-price emails for wishlist books (CHECKLIST 25.6), only for lists
 * whose owner turned them on. Each entry remembers what its owner last saw:
 *
 * - `awaitingRestock`: set while the entry isn't buyable (its edition, or for "any format"
 *   every format of the title in that language, sold out). A check that finds it buyable
 *   again **claims** it (conditional UPDATE back to false) in the transaction that queues
 *   the email, so one restock is one email even with checks running side by side.
 * - `lastPriceCents`: the shown price last seen; a different price is claimed the same
 *   way (UPDATE … WHERE last_price_cents = old) and emailed as "was X, now Y".
 *
 * Runs in the worker after every stock change (the `inventory` check-stock job, which
 * admin price edits queue too) and in the hourly sweep. Redis down → rollback, the next
 * check tries again. The email is composed when sent: emails off by then, the entry gone,
 * or sold out again → nothing is sent (and a sold-out one waits for the next restock).
 */
@Injectable()
export class WishlistAlertsService implements OnModuleInit {
  private readonly log = new Logger("WishlistAlerts");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.wishlistAlert, (d) => this.alertEmail(wishlistAlertOf(d)));
  }

  /** Checks the entries these books stand behind. Returns how many emails were queued. */
  async check(productIds: readonly string[]): Promise<number> {
    const ids = [...new Set(productIds)];
    if (ids.length === 0) return 0;
    const titles = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: { workId: true, language: true },
    });
    if (titles.length === 0) return 0;
    // Entries of these editions, and any-format entries of their titles, on notifying lists.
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
    for (const entry of entries) {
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
          await this.prisma.wishlistItem.updateMany({
            where: { ...key, awaitingRestock: false },
            data: { awaitingRestock: true },
          });
        }
        continue;
      }
      if (entry.awaitingRestock) {
        // Back: claim it, with today's price as the new baseline (the email shows it).
        queued += await this.prisma.$transaction(async (tx) => {
          const claimed = await tx.wishlistItem.updateMany({
            where: { ...key, awaitingRestock: true },
            data: { awaitingRestock: false, lastPriceCents: shown.priceCents },
          });
          if (claimed.count === 0) return 0;
          await this.emails.enqueueWishlistAlerts([{ ...base, wishlistAlert: "restock" }]);
          return 1;
        });
        continue;
      }
      if (entry.lastPriceCents === null) {
        await this.prisma.wishlistItem.updateMany({
          where: { ...key, lastPriceCents: null },
          data: { lastPriceCents: shown.priceCents },
        });
        continue;
      }
      if (entry.lastPriceCents !== shown.priceCents) {
        const from = entry.lastPriceCents;
        queued += await this.prisma.$transaction(async (tx) => {
          const claimed = await tx.wishlistItem.updateMany({
            where: { ...key, lastPriceCents: from },
            data: { lastPriceCents: shown.priceCents },
          });
          if (claimed.count === 0) return 0;
          await this.emails.enqueueWishlistAlerts([
            { ...base, wishlistAlert: "price", fromCents: from, toCents: shown.priceCents },
          ]);
          return 1;
        });
      }
    }
    if (queued > 0) this.log.log(`${queued} wishlist alerts queued`);
    return queued;
  }

  /** The backstop: every book on a list with emails on. */
  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT DISTINCT i.product_id::text AS id
      FROM wishlist_items i JOIN wishlists w ON w.id = i.wishlist_id
      WHERE w.notify`;
    return rows.length === 0 ? 0 : this.check(rows.map((r) => r.id));
  }

  async alertEmail(job: WishlistAlertEmailJob): Promise<MailMessage | null> {
    const [user, entry] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: job.userId },
        select: { email: true, name: true },
      }),
      this.prisma.wishlistItem.findUnique({
        where: { wishlistId_productId: { wishlistId: job.wishlistId, productId: job.productId } },
        select: entrySelect,
      }),
    ]);
    if (!user || !entry || !entry.wishlist.notify || entry.wishlist.userId !== job.userId) {
      return null;
    }
    const { shown, available } = entryFormats(
      entry.product,
      entry.product.work.editions,
      entry.anyFormat,
    );
    if (job.wishlistAlert === "restock" && !(available && entry.product.isActive)) {
      // Sold out again before the email went out: wait for the next restock.
      await this.prisma.wishlistItem.updateMany({
        where: { wishlistId: job.wishlistId, productId: job.productId },
        data: { awaitingRestock: true },
      });
      return null;
    }
    const origin = this.config.env.WEB_ORIGIN[0]!;
    const common = {
      name: user.name,
      listName: entry.wishlist.name,
      book: shown,
      // The shop's routes (apps/web `routes.book`, `routes.accountWishlist`).
      bookUrl: `${origin}/book/${encodeURIComponent(shown.slug)}`,
      wishlistUrl: `${origin}/account/wishlist`,
    };
    const email =
      job.wishlistAlert === "restock"
        ? await renderWishlistAlert({ ...common, kind: "restock" })
        : await renderWishlistAlert({
            ...common,
            kind: "price",
            fromCents: job.fromCents ?? shown.priceCents,
            toCents: job.toCents ?? shown.priceCents,
          });
    return {
      to: user.email,
      ...email,
      idempotencyKey: `wishlist-${job.wishlistAlert}/${job.wishlistId}/${job.productId}/${job.at ?? 0}`,
    };
  }
}
