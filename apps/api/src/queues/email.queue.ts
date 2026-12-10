import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { type JobsOptions, Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import {
  type AccountEmailJob,
  type BackInStockEmailJob,
  EMAIL_JOBS,
  EMAIL_QUEUE,
  type EmailJobData,
  type EmailJobName,
  type GiftCardEmailJob,
  type NewBookEmailJob,
  type NoticeEmailJob,
  type WishlistAlertEmailJob,
} from "./email-job.js";
import {
  accountEmail,
  giftCardEmail,
  noticeEmail,
  orderEmail,
  productEmail,
} from "./email-job-options.js";
import { backInStockEmails, newBookEmails, wishlistEmails } from "./inventory-email-batches.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS } from "./queues.js";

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
    await this.add(() => orderEmail(name, orderId));
  }

  async enqueueForProduct(
    name: EmailJobName,
    productId: string,
    occurrence: string,
  ): Promise<void> {
    await this.add(() => productEmail(name, productId, occurrence));
  }

  async enqueueAccountEmail(
    name: typeof EMAIL_JOBS.verifyEmail | typeof EMAIL_JOBS.passwordReset,
    job: AccountEmailJob,
  ): Promise<void> {
    await this.add(() => accountEmail(name, job));
  }

  // Bulk enqueue failures propagate so callers can roll back their notification claims.
  async enqueueBackInStock(notices: readonly BackInStockEmailJob[]): Promise<void> {
    if (notices.length === 0) return;
    await addWhenReachable(this.bull, () => this.bull.addBulk(backInStockEmails(notices)));
  }

  async enqueueNewBook(notices: readonly Omit<NewBookEmailJob, "newBook">[]): Promise<void> {
    if (notices.length === 0) return;
    await addWhenReachable(this.bull, () => this.bull.addBulk(newBookEmails(notices)));
  }

  async enqueueWishlistAlerts(alerts: readonly WishlistAlertEmailJob[]): Promise<void> {
    if (alerts.length === 0) return;
    const at = Date.now();
    await addWhenReachable(this.bull, () => this.bull.addBulk(wishlistEmails(alerts, at)));
  }

  async enqueueGiftCard(job: GiftCardEmailJob, delayMs: number): Promise<void> {
    await this.add(() => giftCardEmail(job, delayMs));
  }

  async enqueueNotice(job: NoticeEmailJob): Promise<void> {
    await this.add(() => noticeEmail(job));
  }

  private async add(
    build: () => { name: EmailJobName; data: EmailJobData; opts: JobsOptions & { jobId: string } },
  ): Promise<void> {
    const {
      name,
      data,
      opts: { jobId, ...options },
    } = build();
    await addWhenReachable(this.bull, () => this.bull.add(name, data, { ...options, jobId }));
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
