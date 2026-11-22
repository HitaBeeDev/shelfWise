import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { EmailJobs, newBookOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderNewBook } from "../../mail/templates/new-book.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue, type NewBookEmailJob } from "../../queues/email.queue.js";

/** "Sally Rooney", "A and B", "A, B and C". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * ★ New books for followers (CHECKLIST 25.5). An edition is "new" the first time it is
 * active and in stock: then everyone following one of its authors (AUTHOR credits, not
 * translators) gets one email.
 *
 * - `announce(productIds)`: in the worker, after every stock change (the `inventory`
 *   queue's check-stock job, which admin creates, restocks and re-activations queue) and
 *   in the hourly sweep. The book is **claimed by setting `announcedAt`** (a conditional
 *   UPDATE, so concurrent checks announce it once) in the same transaction that queues
 *   one email per follower; Redis down → rollback, the next check tries again.
 * - Books from before this feature, and the seed's imports, start announced: following
 *   tells you about books that arrive later, not the whole back catalogue.
 * - The email is composed when sent: unfollowed by then, the book withdrawn or sold out
 *   again → nothing is sent.
 */
@Injectable()
export class NewBookNoticesService implements OnModuleInit {
  private readonly log = new Logger("NewBookNotices");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.newBook, (d) => this.noticeEmail(newBookOf(d)));
  }

  /** Announces these books where they're new and buyable. Returns how many emails. */
  async announce(productIds: readonly string[]): Promise<number> {
    let queued = 0;
    for (const productId of [...new Set(productIds)].sort()) {
      queued += await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.$queryRaw<{ id: string }[]>`
          UPDATE products SET announced_at = now()
          WHERE id = ${productId}::uuid AND announced_at IS NULL AND is_active AND stock > 0
          RETURNING id::text`;
        if (claimed.length === 0) return 0;
        const followers = await tx.$queryRaw<{ userId: string }[]>`
          SELECT DISTINCT f.user_id::text AS "userId"
          FROM author_follows f
          JOIN product_authors pa ON pa.author_id = f.author_id
          WHERE pa.product_id = ${productId}::uuid AND pa.role = 'AUTHOR'
          ORDER BY 1`;
        // Throws when Redis is down: the claim rolls back, the book stays unannounced.
        await this.emails.enqueueNewBook(followers.map(({ userId }) => ({ userId, productId })));
        return followers.length;
      });
    }
    if (queued > 0) this.log.log(`${queued} new-book notices queued`);
    return queued;
  }

  /** The backstop: every buyable book not yet announced. */
  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM products WHERE announced_at IS NULL AND is_active AND stock > 0`;
    return rows.length === 0 ? 0 : this.announce(rows.map((r) => r.id));
  }

  async noticeEmail({
    userId,
    productId,
  }: Omit<NewBookEmailJob, "newBook">): Promise<MailMessage | null> {
    const [user, book, followed] = await Promise.all([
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
      // The credited authors this reader still follows, in credit order.
      this.prisma.productAuthor.findMany({
        where: { productId, role: "AUTHOR", author: { followers: { some: { userId } } } },
        orderBy: { position: "asc" },
        select: { author: { select: { name: true } } },
      }),
    ]);
    if (!user || !book || !book.isActive || book.stock === 0 || followed.length === 0) {
      return null;
    }
    const origin = this.config.env.WEB_ORIGIN[0]!;
    const email = await renderNewBook({
      name: user.name,
      book,
      followed: joinNames(followed.map((credit) => credit.author.name)),
      // The shop's routes (apps/web `routes.book`, `routes.accountFollowing`).
      bookUrl: `${origin}/book/${encodeURIComponent(book.slug)}`,
      followingUrl: `${origin}/account/following`,
    });
    return { to: user.email, ...email, idempotencyKey: `new-book/${productId}/${userId}` };
  }
}
