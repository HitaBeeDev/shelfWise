import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EmailQueue } from "../../queues/email.queue.js";

/**
 * An edition is new the first time it's active and in stock. It's claimed by setting
 * `announcedAt` conditionally, so concurrent checks announce it once. Seeded books start
 * announced: following covers books that arrive later, not the back catalogue.
 */
@Injectable()
export class NewBookNoticesService {
  private readonly log = new Logger("NewBookNotices");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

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
        // Throws when Redis is down, rolling the claim back.
        await this.emails.enqueueNewBook(followers.map(({ userId }) => ({ userId, productId })));
        return followers.length;
      });
    }
    if (queued > 0) this.log.log(`${queued} new-book notices queued`);
    return queued;
  }

  async sweep(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM products WHERE announced_at IS NULL AND is_active AND stock > 0`;
    return rows.length === 0 ? 0 : this.announce(rows.map((r) => r.id));
  }
}
