import { Injectable, Logger } from "@nestjs/common";
import { SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * ★ Privacy promise (Datenschutzerklärung): search logs are kept for
 * SEARCH_LOG_RETENTION_DAYS, then deleted. Run daily by the maintenance job
 * (src/queues/maintenance.jobs.ts); the `created_at` index makes the delete cheap.
 */
@Injectable()
export class SearchLogRetentionService {
  private readonly log = new Logger("SearchLogRetention");

  constructor(private readonly prisma: PrismaService) {}

  /** Deletes every search log older than the retention period. Returns how many. */
  async purge(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - SEARCH_LOG_RETENTION_DAYS * DAY_MS);
    const { count } = await this.prisma.searchLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    this.log.log(`Deleted ${count} search logs older than ${cutoff.toISOString()}`);
    return count;
  }
}
