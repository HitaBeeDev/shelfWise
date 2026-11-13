import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";

export const PAYMENTS_QUEUE = "payments";
export const CAPTURE_PAYMENT_JOB = "capture-payment";
/**
 * ★ Repeatable (CHECKLIST 14.3): abandoned PENDING orders → EXPIRED, PaymentIntent
 * cancelled. Every 15 minutes, so an order expires at most ~15 min after its 24 h.
 */
export const EXPIRE_PENDING_ORDERS_JOB = "expire-pending-orders";
export const EXPIRE_PENDING_ORDERS_EVERY = "*/15 * * * *";
/**
 * ★ Repeatable (CHECKLIST 14.3): AUTHORIZED orders still not captured 24 h after the
 * authorisation are flagged to the admin. Hourly, at minute 5.
 */
export const FLAG_STUCK_CAPTURES_JOB = "flag-stuck-captures";
export const FLAG_STUCK_CAPTURES_EVERY = "5 * * * *";

/** The repeatable jobs of the `payments` queue, registered by the worker (PaymentJobs). */
export const PAYMENTS_SCHEDULES = {
  [EXPIRE_PENDING_ORDERS_JOB]: EXPIRE_PENDING_ORDERS_EVERY,
  [FLAG_STUCK_CAPTURES_JOB]: FLAG_STUCK_CAPTURES_EVERY,
} as const;

export interface CapturePaymentJob {
  orderId: string;
}

/**
 * ★ Retried with backoff (CHECKLIST 14.2): 8 attempts, 30 s doubling each time (30 s, 1 min,
 * 2 min … ~1 h), about 2 hours in all, far inside the ~7-day card authorisation. A job
 * that still fails is kept for inspection, and the stale-AUTHORIZED check (CHECKLIST 14.3)
 * flags the order to the admin.
 */
export const CAPTURE_RETRY = {
  attempts: 8,
  backoff: { type: "exponential", delay: 30_000 },
} as const;

/** One capture job per order, however often it is queued. BullMQ forbids ":" in ids. */
export const captureJobId = (orderId: string) => `capture-${orderId}`;

/**
 * Producer side of the `payments` queue (CHECKLIST 14.2): after an authorisation reserved
 * the stock, capture the payment. The worker captures with the idempotency key
 * `capture:{orderId}` and retries with backoff (the capture job item). Throws when Redis
 * is unreachable: the caller (an after-commit step) logs it, and the stale-AUTHORIZED
 * sweep (CHECKLIST 14.3) is the backstop.
 */
@Injectable()
export class PaymentsQueue implements OnModuleDestroy {
  private queue: Queue<CapturePaymentJob> | undefined;

  constructor(private readonly config: AppConfig) {}

  private get bull(): Queue<CapturePaymentJob> {
    this.queue ??= new Queue<CapturePaymentJob>(PAYMENTS_QUEUE, {
      connection: { url: this.config.env.REDIS_URL },
      defaultJobOptions: {
        ...CAPTURE_RETRY,
        removeOnComplete: 1_000,
        removeOnFail: false, // kept for inspection
      },
    });
    return this.queue;
  }

  async enqueueCapture(orderId: string): Promise<void> {
    await this.bull.add(CAPTURE_PAYMENT_JOB, { orderId }, { jobId: captureJobId(orderId) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
