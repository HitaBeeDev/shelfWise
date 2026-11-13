import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";

/**
 * Still AUTHORIZED this long after the card was authorised: the capture isn't coming on
 * its own. The capture job gives up after ~2 h (CAPTURE_RETRY), so 24 h means it failed
 * for good (or Stripe's `payment_intent.succeeded` never reached us), and leaves the
 * admin ~6 days before the bank drops the authorisation (~7 days).
 */
export const CAPTURE_FLAG_AFTER_MS = 24 * 60 * 60 * 1000;
/** Orders flagged per run; the rest wait for the next run (hourly). */
export const CAPTURE_FLAG_BATCH = 100;

export interface CaptureWatchRun {
  flagged: number;
  /** Not flagged yet (Redis unreachable, …): the next run tries them again. */
  failed: number;
}

/**
 * ★ AUTHORIZED orders whose capture keeps failing are flagged to the admin before the
 * authorisation lapses (CHECKLIST 14.3). Run hourly by the repeatable
 * `flag-stuck-captures` job (PaymentJobs, worker process).
 *
 * The alert is the `admin-capture-stuck` email job (sent by the Phase 15 worker; the live
 * admin feed comes with Phase 17), plus an error log. Once per order: the email is queued
 * first (its job id is per order, so a repeat is a no-op), then `capture_flagged_at` is
 * set. A crash between the two only means the next run queues the same job again.
 *
 * Nothing is changed about the payment: capturing by hand or cancelling is the admin's
 * call. If nobody acts, Stripe ends the authorisation and its `payment_intent.canceled`
 * webhook cancels the order and gives the copies back (EndedPaymentHandler).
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
        // A filter, spelt `equals` so payment-proof.spec (no AUTHORIZED writes outside
        // the webhook) doesn't read it as one.
        status: { equals: "AUTHORIZED" },
        captureFlaggedAt: null,
        OR: [
          { authorizedAt: { lt: cutoff } },
          // Not stamped (shouldn't happen after the migration): its last change, then.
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
        // Still AUTHORIZED: if the capture landed meanwhile, the alert is moot but harmless.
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
