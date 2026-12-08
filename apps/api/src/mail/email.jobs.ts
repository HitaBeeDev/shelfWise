import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import {
  type AccountEmailJob,
  type BackInStockEmailJob,
  type EmailJobData,
  type EmailJobName,
  type GiftCardEmailJob,
  type NewBookEmailJob,
  type NoticeEmailJob,
  type WishlistAlertEmailJob,
} from "../queues/email.queue.js";
import { QUEUES, workerOptions } from "../queues/queues.js";
import { type MailMessage, MailTransport } from "./mail-transport.js";

/**
 * Null when there's nothing to send any more, e.g. the order was refunded before the
 * confirmation went out.
 */
export type EmailComposer = (data: EmailJobData) => Promise<MailMessage | null>;

/** A job without one can never be sent. */
export function orderIdOf(data: EmailJobData): string {
  if ("orderId" in data) return data.orderId;
  throw new UnrecoverableError("Email job without an orderId");
}

/** A job without one can never be sent. */
export function productIdOf(data: EmailJobData): string {
  if ("productId" in data) return data.productId;
  throw new UnrecoverableError("Email job without a productId");
}

export function accountEmailOf(data: EmailJobData): AccountEmailJob {
  if ("token" in data && "userId" in data) return data;
  throw new UnrecoverableError("Account email job without a userId and token");
}

export function backInStockOf(data: EmailJobData): BackInStockEmailJob {
  if ("userId" in data && "productId" in data && "subscriptionId" in data) return data;
  throw new UnrecoverableError("Back-in-stock job without its user, book and subscription");
}

export function newBookOf(data: EmailJobData): NewBookEmailJob {
  if ("newBook" in data && "userId" in data && "productId" in data) return data;
  throw new UnrecoverableError("New-book job without its user and book");
}

export function wishlistAlertOf(data: EmailJobData): WishlistAlertEmailJob {
  if ("wishlistAlert" in data) return data;
  throw new UnrecoverableError("Wishlist alert job without its entry");
}

export function giftCardOf(data: EmailJobData): GiftCardEmailJob {
  if ("giftCardId" in data && "code" in data) return data;
  throw new UnrecoverableError("Gift card email job without its card and code");
}

export function noticeOf(data: EmailJobData): NoticeEmailJob {
  if ("notice" in data && "refId" in data) return data;
  throw new UnrecoverableError("Notice email job without its row");
}

/** For logs: never the token or a gift card code. */
const about = (data: EmailJobData) => {
  if ("notice" in data) return `${data.notice} ${data.refId}`;
  if ("giftCardId" in data) return `gift card ${data.giftCardId}`;
  if ("orderId" in data) return data.orderId;
  if ("wishlistAlert" in data) return `wishlist ${data.wishlistId}, book ${data.productId}`;
  if ("userId" in data && "productId" in data) return `user ${data.userId}, book ${data.productId}`;
  if ("productId" in data) return data.productId;
  return `user ${data.userId}`;
};

export type EmailOutcome = "sent" | `skipped: ${string}`;

/**
 * Domain modules register a composer per template, so mail never reads orders itself.
 * Composers read data when the job runs, never from the payload, so an email is never
 * older than the database. A job without a composer fails unrecoverably and waits in the
 * failed set; send failures are retried with backoff.
 */
@Injectable()
export class EmailJobs implements OnModuleDestroy {
  private readonly log = new Logger("EmailJobs");
  private readonly composers = new Map<string, EmailComposer>();
  private worker: Worker<EmailJobData> | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly transport: MailTransport,
  ) {}

  register(name: EmailJobName, composer: EmailComposer): void {
    if (this.composers.has(name)) throw new Error(`Email ${name} registered twice`);
    this.composers.set(name, composer);
  }

  async run(job: Pick<Job<EmailJobData>, "name" | "data">): Promise<EmailOutcome> {
    const compose = this.composers.get(job.name);
    if (!compose) {
      throw new UnrecoverableError(`No template for email ${job.name} yet: kept as failed`);
    }
    const message = await compose(job.data);
    if (!message) {
      this.log.log(`${job.name} for ${about(job.data)}: nothing to send`);
      return "skipped: nothing to send";
    }
    await this.transport.send(message);
    this.log.log(`${job.name} for ${about(job.data)} sent through ${this.transport.name}`);
    return "sent";
  }

  /** Worker process only. */
  start(): void {
    this.worker = new Worker<EmailJobData>(QUEUES.email, (job) => this.run(job), {
      ...workerOptions(this.config.env.REDIS_URL),
      concurrency: 5,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "email"} ${job ? about(job.data) : ""} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${QUEUES.email}: ${[...this.composers.keys()].join(", ") || "none"}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
