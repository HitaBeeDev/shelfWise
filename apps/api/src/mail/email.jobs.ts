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
  type SpecialOrderEmailJob,
  type WishlistAlertEmailJob,
} from "../queues/email.queue.js";
import { QUEUES, workerOptions } from "../queues/queues.js";
import { type MailMessage, MailTransport } from "./mail-transport.js";

/**
 * Builds one email for a job: the message, or null when there is nothing to send any
 * more (the order changed since, e.g. refunded before the confirmation went out).
 */
export type EmailComposer = (data: EmailJobData) => Promise<MailMessage | null>;

/** The order an order email is about; a job without one can never be sent. */
export function orderIdOf(data: EmailJobData): string {
  if ("orderId" in data) return data.orderId;
  throw new UnrecoverableError("Email job without an orderId");
}

/** The book a book email is about; a job without one can never be sent. */
export function productIdOf(data: EmailJobData): string {
  if ("productId" in data) return data.productId;
  throw new UnrecoverableError("Email job without a productId");
}

/** The account and link token an account email is about. */
export function accountEmailOf(data: EmailJobData): AccountEmailJob {
  if ("token" in data && "userId" in data) return data;
  throw new UnrecoverableError("Account email job without a userId and token");
}

/** The customer and book a back-in-stock notice is about. */
export function backInStockOf(data: EmailJobData): BackInStockEmailJob {
  if ("userId" in data && "productId" in data && "subscriptionId" in data) return data;
  throw new UnrecoverableError("Back-in-stock job without its user, book and subscription");
}

/** The follower and book a new-book notice is about. */
export function newBookOf(data: EmailJobData): NewBookEmailJob {
  if ("newBook" in data && "userId" in data && "productId" in data) return data;
  throw new UnrecoverableError("New-book job without its user and book");
}

/** The wishlist entry an alert is about. */
export function wishlistAlertOf(data: EmailJobData): WishlistAlertEmailJob {
  if ("wishlistAlert" in data) return data;
  throw new UnrecoverableError("Wishlist alert job without its entry");
}

/** The special order an answer email is about. */
export function specialOrderOf(data: EmailJobData): SpecialOrderEmailJob {
  if ("specialOrderId" in data) return data;
  throw new UnrecoverableError("Special-order email job without its request");
}

/** The gift card a delivery email is about (with its raw code). */
export function giftCardOf(data: EmailJobData): GiftCardEmailJob {
  if ("giftCardId" in data && "code" in data) return data;
  throw new UnrecoverableError("Gift card email job without its card and code");
}

/** The row a service notice is about. */
export function noticeOf(data: EmailJobData): NoticeEmailJob {
  if ("notice" in data && "refId" in data) return data;
  throw new UnrecoverableError("Notice email job without its row");
}

/** What a job is about, for logs. Never the token, never a gift card code. */
const about = (data: EmailJobData) => {
  if ("notice" in data) return `${data.notice} ${data.refId}`;
  if ("giftCardId" in data) return `gift card ${data.giftCardId}`;
  if ("orderId" in data) return data.orderId;
  if ("specialOrderId" in data) return `special order ${data.specialOrderId}`;
  if ("wishlistAlert" in data) return `wishlist ${data.wishlistId}, book ${data.productId}`;
  if ("userId" in data && "productId" in data) return `user ${data.userId}, book ${data.productId}`;
  if ("productId" in data) return data.productId;
  return `user ${data.userId}`;
};

export type EmailOutcome = "sent" | `skipped: ${string}`;

/**
 * ★ The `email` queue's processor (CHECKLIST 15), worker process only. Each email job
 * names a template; the domain module that owns it registers a composer (e.g. the order
 * confirmation in OrdersModule), so mail stays infrastructure and never reads orders
 * itself. The composer reads the data when the job runs, never from the payload: an
 * email never shows data older than the database.
 *
 * Errors: a job with no composer yet stops for good (`UnrecoverableError`) and stays in
 * the failed set, to be retried once its template exists; a send failure is thrown and
 * BullMQ retries with backoff (`QUEUE_DEFAULTS.email`: 6 tries, 1 min doubling).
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

  /** Called by the owning module on startup (`onModuleInit`). */
  register(name: EmailJobName, composer: EmailComposer): void {
    if (this.composers.has(name)) throw new Error(`Email ${name} registered twice`);
    this.composers.set(name, composer);
  }

  /** Runs one job (the worker calls it; tests too). */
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

  /** Starts processing the `email` queue (worker process only). */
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
