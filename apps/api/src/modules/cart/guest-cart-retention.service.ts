import { Injectable, Logger } from "@nestjs/common";
import { GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * ★ Privacy promise (Datenschutzerklärung): a guest cart unused for
 * GUEST_CART_RETENTION_DAYS is deleted, its lines with it (cascade). "Used" means read or
 * changed: both bump `carts.updated_at` (CartService), which `carts_updated_at_idx`
 * makes cheap to filter. Signed-in users' carts are never touched. Run daily by the
 * maintenance job (src/queues/maintenance.jobs.ts).
 */
@Injectable()
export class GuestCartRetentionService {
  private readonly log = new Logger("GuestCartRetention");

  constructor(private readonly prisma: PrismaService) {}

  /** Deletes every guest cart unused for the retention period. Returns how many. */
  async purge(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - GUEST_CART_RETENTION_DAYS * DAY_MS);
    const { count } = await this.prisma.cart.deleteMany({
      where: { userId: null, updatedAt: { lt: cutoff } },
    });
    this.log.log(`Deleted ${count} guest carts unused since ${cutoff.toISOString()}`);
    return count;
  }
}
