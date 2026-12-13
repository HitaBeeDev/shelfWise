import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import {
  addWhenReachable,
  CAPTURE_RETRY,
  producerConnection,
  QUEUE_DEFAULTS,
  QUEUES,
} from "./queues.js";

export { CAPTURE_RETRY };
export const PAYMENTS_QUEUE = QUEUES.payments;
export const CAPTURE_PAYMENT_JOB = "capture-payment";
/**
 * Every 15 minutes, so an abandoned order expires at most ~15 min after its 24 h.
 */
export const EXPIRE_PENDING_ORDERS_JOB = "expire-pending-orders";
export const EXPIRE_PENDING_ORDERS_EVERY = "*/15 * * * *";
/**
 * Flags AUTHORIZED orders not captured 24 h after authorisation.
 */
export const FLAG_STUCK_CAPTURES_JOB = "flag-stuck-captures";
export const FLAG_STUCK_CAPTURES_EVERY = "5 * * * *";

/**
 * Queues captures that never reached Redis. Soon after an outage ends, so the card is
 * charged within minutes.
 */
export const REQUEUE_CAPTURES_JOB = "requeue-captures";
export const REQUEUE_CAPTURES_EVERY = "*/5 * * * *";

export const PAYMENTS_SCHEDULES = {
  [EXPIRE_PENDING_ORDERS_JOB]: EXPIRE_PENDING_ORDERS_EVERY,
  [FLAG_STUCK_CAPTURES_JOB]: FLAG_STUCK_CAPTURES_EVERY,
  [REQUEUE_CAPTURES_JOB]: REQUEUE_CAPTURES_EVERY,
} as const;

export interface CapturePaymentJob {
  orderId: string;
}

/** BullMQ forbids ":" in ids. */
export const captureJobId = (orderId: string) => `capture-${orderId}`;

/**
 * Throws when Redis is unreachable; the after-commit caller logs it and the
 * requeue-captures sweep is the backstop.
 */
@Injectable()
export class PaymentsQueue implements OnModuleDestroy {
  private queue: Queue<CapturePaymentJob> | undefined;

  constructor(private readonly config: AppConfig) {}

  private get bull(): Queue<CapturePaymentJob> {
    this.queue ??= new Queue<CapturePaymentJob>(PAYMENTS_QUEUE, {
      connection: producerConnection(this.config.env.REDIS_URL),
      defaultJobOptions: QUEUE_DEFAULTS.payments,
    });
    return this.queue;
  }

  async enqueueCapture(orderId: string): Promise<void> {
    await addWhenReachable(this.bull, () =>
      this.bull.add(CAPTURE_PAYMENT_JOB, { orderId }, { jobId: captureJobId(orderId) }),
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
