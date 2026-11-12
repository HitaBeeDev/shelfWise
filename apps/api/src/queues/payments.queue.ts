import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";

export const PAYMENTS_QUEUE = "payments";
export const CAPTURE_PAYMENT_JOB = "capture-payment";

export interface CapturePaymentJob {
  orderId: string;
}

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
        attempts: 8,
        backoff: { type: "exponential", delay: 30_000 },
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
