import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";

export const EMAIL_QUEUE = QUEUES.email;

/**
 * The emails the API and worker ask for. The payload is only an id (the order's, or the
 * book's): the worker reads the data when it sends, so an email never shows data older
 * than the database.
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
  /** To the shop: a book's stock fell to its low-stock threshold (LowStockService). */
  adminLowStock: "admin-low-stock",
} as const;
export type EmailJobName = (typeof EMAIL_JOBS)[keyof typeof EMAIL_JOBS];

/** An email about an order, or about a book. */
export type EmailJobData = { orderId: string } | { productId: string };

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
  private queue: Queue<EmailJobData> | undefined;

  constructor(private readonly config: AppConfig) {}

  private get bull(): Queue<EmailJobData> {
    this.queue ??= new Queue<EmailJobData>(EMAIL_QUEUE, {
      connection: producerConnection(this.config.env.REDIS_URL),
      defaultJobOptions: QUEUE_DEFAULTS.email,
    });
    return this.queue;
  }

  async enqueue(name: EmailJobName, orderId: string): Promise<void> {
    await this.bull.add(name, { orderId }, { jobId: emailJobId(name, orderId) });
  }

  /**
   * An email about a book, once per `occurrence` (e.g. one low-stock crossing): the same
   * occurrence queued again is the same job, so it's sent once.
   */
  async enqueueForProduct(
    name: EmailJobName,
    productId: string,
    occurrence: string,
  ): Promise<void> {
    await this.bull.add(name, { productId }, { jobId: `email-${name}-${productId}-${occurrence}` });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
