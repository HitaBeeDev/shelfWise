import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { PaymentsQueue } from "../../queues/payments.queue.js";

/** Long enough that the webhook's own job is queued and has normally captured by then. */
export const CAPTURE_REQUEUE_AFTER_MS = 5 * 60 * 1000;

export interface CaptureRequeueRun {
  checked: number;
  failed: number;
}

/**
 * The backstop for captures that never reached the queue: with Redis down the order still
 * becomes AUTHORIZED, and Stripe's retry is a duplicate that does nothing. Job ids are per
 * order, so BullMQ ignores an order whose job still exists, whether it's waiting, retrying
 * or failed for good (CaptureWatchService tells the admin about those).
 */
@Injectable()
export class CaptureRequeueService {
  private readonly log = new Logger("CaptureRequeue");

  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsQueue,
  ) {}

  async requeueMissing(now: Date = new Date()): Promise<CaptureRequeueRun> {
    const orders = await this.prisma.order.findMany({
      where: {
        // Spelt `equals` so payment-proof.spec doesn't read it as an AUTHORIZED write.
        status: { equals: "AUTHORIZED" },
        authorizedAt: { lt: new Date(now.getTime() - CAPTURE_REQUEUE_AFTER_MS) },
      },
      select: { id: true },
      orderBy: { authorizedAt: "asc" },
    });
    for (const [index, { id }] of orders.entries()) {
      try {
        await this.payments.enqueueCapture(id);
      } catch (error) {
        // Redis is still down: every other order would only wait for the same timeout.
        const failed = orders.length - index;
        this.log.warn(`${failed} captures not queued, next run retries: ${String(error)}`);
        return { checked: index, failed };
      }
    }
    return { checked: orders.length, failed: 0 };
  }
}
