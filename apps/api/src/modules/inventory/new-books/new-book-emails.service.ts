import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../../config/config.module.js";
import { EmailJobs } from "../../../mail/email.jobs.js";
import { newBookOf } from "../../../mail/email-job-payload.js";
import type { MailMessage } from "../../../mail/mail-transport.js";
import { renderNewBook } from "../../../mail/templates/new-book.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EMAIL_JOBS, type NewBookEmailJob } from "../../../queues/email-job.js";

/** "Anna, Ben and Clara". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Tells a follower about a new book; nothing if it sold out or they unfollowed meanwhile. */
@Injectable()
export class NewBookEmails implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailJobs: EmailJobs,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emailJobs.register(EMAIL_JOBS.newBook, (d) => this.noticeEmail(newBookOf(d)));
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
      bookUrl: `${origin}/book/${encodeURIComponent(book.slug)}`,
      followingUrl: `${origin}/account/following`,
    });
    return { to: user.email, ...email, idempotencyKey: `new-book/${productId}/${userId}` };
  }
}
