import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";

import type { RequestUser } from "../../common/request-user.js";
import { AppConfig } from "../../config/config.module.js";
import { backInStockOf, EmailJobs } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderBackInStock } from "../../mail/templates/back-in-stock.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type BackInStockEmailJob, EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";

/** Subscriptions claimed per transaction; a big waiting list goes out in batches. */
export const NOTIFY_BATCH = 200;

const SIGN_IN = "Sign in to be told when this book is back.";
const NOT_FOUND = "No book with that address.";

/**
 * ★ Back-in-stock notices (CHECKLIST 15), signed-in customers only (decided 2026-11-13):
 * the account's email is verified, so asking is consent and no double opt-in is needed.
 *
 * - `subscribe` / `cancel`: `POST` / `DELETE /books/:slug/notify-me`, both idempotent.
 *   Only for a sold-out book (409 while in stock: buy it instead).
 * - `notify(productIds)`: in the worker, after every stock change (the `inventory`
 *   queue's check-stock job) and in the hourly sweep. For a book that is in stock and
 *   active, its subscriptions are **claimed by deleting them** (`FOR UPDATE SKIP LOCKED`,
 *   so concurrent checks split the list instead of doubling it) in the same transaction
 *   that queues one email per subscription; Redis down → rollback, nobody is lost.
 * - The email is composed when sent: sold out again by then → the subscription is put
 *   back and nothing is sent (no "it's back" for a book that isn't).
 */
@Injectable()
export class BackInStockService implements OnModuleInit {
  private readonly log = new Logger("BackInStock");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.backInStock, (d) => this.noticeEmail(backInStockOf(d)));
  }

  async status(user: RequestUser | null, slug: string): Promise<{ subscribed: boolean }> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    const row = await this.prisma.backInStockSubscription.findUnique({
      where: { userId_productId: { userId: user.id, productId: book.id } },
      select: { id: true },
    });
    return { subscribed: row !== null };
  }

  async subscribe(user: RequestUser | null, slug: string): Promise<void> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    if (book.stock > 0) {
      throw new ConflictException("This book is in stock: you can order it now.");
    }
    if (book.outOfPrint) {
      throw new ConflictException("This edition is out of print: it won't be back.");
    }
    await this.prisma.backInStockSubscription.createMany({
      data: { userId: user.id, productId: book.id },
      skipDuplicates: true, // asking twice is asking once
    });
  }

  async cancel(user: RequestUser | null, slug: string): Promise<void> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    await this.prisma.backInStockSubscription.deleteMany({
      where: { userId: user.id, productId: book.id },
    });
  }

  /** Queues the notices for these books, where they're in stock. Returns how many. */
  async notify(productIds: readonly string[]): Promise<number> {
    let queued = 0;
    for (const productId of [...new Set(productIds)].sort()) {
      for (;;) {
        const claimed = await this.prisma.$transaction(async (tx) => {
          const rows = await tx.$queryRaw<{ subscriptionId: string; userId: string }[]>`
            DELETE FROM back_in_stock_subscriptions
            WHERE id IN (
              SELECT s.id FROM back_in_stock_subscriptions s
              JOIN products p ON p.id = s.product_id
              WHERE s.product_id = ${productId}::uuid AND p.stock > 0 AND p.is_active
              ORDER BY s.created_at, s.id
              LIMIT ${NOTIFY_BATCH}
              FOR UPDATE OF s SKIP LOCKED
            )
            RETURNING id::text AS "subscriptionId", user_id::text AS "userId"`;
          // Throws when Redis is down: the deletes roll back, the subscriptions stay.
          await this.emails.enqueueBackInStock(rows.map((r) => ({ ...r, productId })));
          return rows.length;
        });
        queued += claimed;
        if (claimed < NOTIFY_BATCH) break;
      }
    }
    if (queued > 0) this.log.log(`${queued} back-in-stock notices queued`);
    return queued;
  }

  /** The backstop: every in-stock book that still has subscribers. */
  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT DISTINCT p.id::text FROM products p
      JOIN back_in_stock_subscriptions s ON s.product_id = p.id
      WHERE p.stock > 0 AND p.is_active`;
    return rows.length === 0 ? 0 : this.notify(rows.map((r) => r.id));
  }

  async noticeEmail({
    userId,
    productId,
    subscriptionId,
  }: BackInStockEmailJob): Promise<MailMessage | null> {
    const [user, book] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } }),
      this.prisma.product.findUnique({
        where: { id: productId },
        select: {
          slug: true,
          title: true,
          authorNames: true,
          priceCents: true,
          stock: true,
          isActive: true,
        },
      }),
    ]);
    if (!user || !book || !book.isActive) return null;
    if (book.stock === 0) {
      // Sold out again before the email went out: keep their place for the next restock.
      await this.prisma.backInStockSubscription.createMany({
        data: { userId, productId },
        skipDuplicates: true,
      });
      return null;
    }
    const origin = this.config.env.WEB_ORIGIN[0]!;
    const email = await renderBackInStock({
      name: user.name,
      book,
      // The shop's book page (apps/web `routes.book`).
      bookUrl: `${origin}/book/${encodeURIComponent(book.slug)}`,
    });
    return { to: user.email, ...email, idempotencyKey: `back-in-stock/${subscriptionId}` };
  }

  private async book(slug: string) {
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, stock: true, outOfPrint: true },
    });
    if (!book) throw new NotFoundException(NOT_FOUND);
    return book;
  }
}
