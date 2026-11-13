import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";

export const EMAIL_QUEUE = "email";

/**
 * The emails the API asks for. The payload is only the order id: the worker reads the
 * order when it sends, so an email never shows data older than the order.
 */
export const EMAIL_JOBS = {
  /** To the customer: the payment was captured, the order is confirmed. */
  orderConfirmation: "order-confirmation",
  /** To the customer: the order is on its way, with the tracking number. */
  orderShipped: "order-shipped",
  /** To the customer: the book sold out before payment, nothing was charged. */
  orderSoldOut: "order-sold-out",
  /** To the shop: an order was cancelled because a book sold out at authorisation. */
  adminOrderSoldOut: "admin-order-sold-out",
  /** To the shop: an order is still not captured a day after authorisation (CaptureWatch). */
  adminCaptureStuck: "admin-capture-stuck",
} as const;
export type EmailJobName = (typeof EMAIL_JOBS)[keyof typeof EMAIL_JOBS];

export interface OrderEmailJob {
  orderId: string;
}

/**
 * Deterministic id per email and order (CHECKLIST 15 "job ids deterministic for dedupe"):
 * a duplicate webhook or a retried step never sends a second email. BullMQ forbids ":".
 */
export const emailJobId = (name: EmailJobName, orderId: string) => `email-${name}-${orderId}`;

/**
 * Producer side of the `email` queue. Sending (templates, Mailpit locally, Resend in
 * production) is the worker's job, CHECKLIST Phase 15; until it exists the jobs wait in
 * Redis and nothing is sent. Throws when Redis is unreachable: callers are after-commit
 * steps, which log it.
 */
@Injectable()
export class EmailQueue implements OnModuleDestroy {
  private queue: Queue<OrderEmailJob> | undefined;

  constructor(private readonly config: AppConfig) {}

  private get bull(): Queue<OrderEmailJob> {
    this.queue ??= new Queue<OrderEmailJob>(EMAIL_QUEUE, {
      connection: { url: this.config.env.REDIS_URL },
      defaultJobOptions: {
        attempts: 6,
        backoff: { type: "exponential", delay: 60_000 },
        removeOnComplete: 1_000,
        removeOnFail: false, // kept for inspection
      },
    });
    return this.queue;
  }

  async enqueue(name: EmailJobName, orderId: string): Promise<void> {
    await this.bull.add(name, { orderId }, { jobId: emailJobId(name, orderId) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
