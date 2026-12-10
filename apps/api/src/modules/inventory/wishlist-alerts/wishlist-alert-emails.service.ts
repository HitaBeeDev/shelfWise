import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs } from "../../../mail/email.jobs.js";
import { wishlistAlertOf } from "../../../mail/email-job-payload.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderWishlistAlert } from "../../../mail/templates/wishlist-alert.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EMAIL_JOBS, type WishlistAlertEmailJob } from "../../../queues/email-job.js";
import { entryFormats } from "../../products/best-format.js";
import { entrySelect } from "./wishlist-alert-entries.js";

/**
 * Writes a queued alert as it is when sent; a restock that sold out again meanwhile sends
 * nothing and waits for the next one.
 */
@Injectable()
export class WishlistAlertEmails implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.wishlistAlert, (d) => this.alertEmail(wishlistAlertOf(d)));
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
