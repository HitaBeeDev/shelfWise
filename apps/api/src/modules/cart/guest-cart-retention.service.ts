import { Injectable, Logger } from "@nestjs/common";
import { GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Retention promised in the privacy policy. Reads count as use too. Signed-in users' carts
 * are never touched.
 */
@Injectable()
export class GuestCartRetentionService {
  private readonly log = new Logger("GuestCartRetention");

  constructor(private readonly prisma: PrismaService) {}

  async purge(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - GUEST_CART_RETENTION_DAYS * DAY_MS);
    const { count } = await this.prisma.cart.deleteMany({
      where: { userId: null, updatedAt: { lt: cutoff } },
    });
    this.log.log(`Deleted ${count} guest carts unused since ${cutoff.toISOString()}`);
    return count;
  }
}
