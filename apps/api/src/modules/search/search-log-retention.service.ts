import { Injectable, Logger } from "@nestjs/common";
import { SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Retention promised in the privacy policy. Runs nightly; the `created_at` index keeps the
 * delete cheap.
 */
@Injectable()
export class SearchLogRetentionService {
  private readonly log = new Logger("SearchLogRetention");

  constructor(private readonly prisma: PrismaService) {}

  async purge(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - SEARCH_LOG_RETENTION_DAYS * DAY_MS);
    const { count } = await this.prisma.searchLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    this.log.log(`Deleted ${count} search logs older than ${cutoff.toISOString()}`);
    return count;
  }
}
