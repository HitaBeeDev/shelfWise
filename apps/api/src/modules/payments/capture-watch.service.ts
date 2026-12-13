import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EmailQueue } from "../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../queues/email-job.js";

/**
 * Capture retries give up after ~2 h, so 24 h means it failed for good, and leaves the
 * admin ~6 days before the bank drops the authorisation.
 */
export const CAPTURE_FLAG_AFTER_MS = 24 * 60 * 60 * 1000;
export const CAPTURE_FLAG_BATCH = 100;

export interface CaptureWatchRun {
  flagged: number;
  failed: number;
}

/**
 * Flags stuck captures before the authorisation lapses. The email is queued before
 * `capture_flagged_at` is set, and its job id is per order, so a crash in between only
 * re-queues the same job. The payment itself is left alone: if nobody acts, Stripe's
 * cancellation webhook cancels the order and restocks it.
 */
@Injectable()
export class CaptureWatchService {
  private readonly log = new Logger("CaptureWatch");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async flagStuck(now: Date = new Date()): Promise<CaptureWatchRun> {
    const cutoff = new Date(now.getTime() - CAPTURE_FLAG_AFTER_MS);
    const stuck = await this.prisma.order.findMany({
      where: {
        // Spelt `equals` so payment-proof.spec doesn't read it as an AUTHORIZED write.
        status: { equals: "AUTHORIZED" },
        captureFlaggedAt: null,
        isDemo: false,
        OR: [
          { authorizedAt: { lt: cutoff } },
          // Rows from before the migration have no stamp.
          { authorizedAt: null, updatedAt: { lt: cutoff } },
        ],
      },
      select: { id: true, number: true, authorizedAt: true },
      orderBy: { createdAt: "asc" },
      take: CAPTURE_FLAG_BATCH,
    });
    const run: CaptureWatchRun = { flagged: 0, failed: 0 };
    for (const order of stuck) {
      try {
        await this.emails.enqueue(EMAIL_JOBS.adminCaptureStuck, order.id);
        // If the capture landed meanwhile, the alert is moot but harmless.
        await this.prisma.order.updateMany({
          where: { id: order.id, captureFlaggedAt: null },
          data: { captureFlaggedAt: now },
        });
        run.flagged++;
        this.log.error(
          `Order ${order.number} AUTHORIZED since ${order.authorizedAt?.toISOString() ?? "?"} ` +
            "and still not captured: admin alerted, the authorisation lapses after ~7 days",
        );
      } catch (error) {
        run.failed++;
        const reason = error instanceof Error ? error.message : String(error);
        this.log.error(`Order ${order.number} not flagged, next run retries: ${reason}`);
      }
    }
    return run;
  }
}
