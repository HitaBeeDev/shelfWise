import { createHash } from "node:crypto";

import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";

export const EMAIL_QUEUE = QUEUES.email;

/**
 * Payloads carry ids only; the worker reads the data when it sends, so an email never
 * shows data older than the database.
 */
export const EMAIL_JOBS = {
  /** Sent once the payment is captured. */
  orderConfirmation: "order-confirmation",
  orderShipped: "order-shipped",
  orderSoldOut: "order-sold-out",
  adminOrderSoldOut: "admin-order-sold-out",
  adminCaptureStuck: "admin-capture-stuck",
  adminLowStock: "admin-low-stock",
  verifyEmail: "verify-email",
  passwordReset: "password-reset",
  backInStock: "back-in-stock",
  newBook: "new-book",
  wishlistAlert: "wishlist-alert",
  giftCard: "gift-card",
  customerNotice: "customer-notice",
} as const;
export type EmailJobName = (typeof EMAIL_JOBS)[keyof typeof EMAIL_JOBS];

/**
 * The database keeps only the token's hash, so the raw token reaches the worker in the job.
 * The job is deleted once sent, and the token is never logged or put in a job id.
 */
export interface AccountEmailJob {
  userId: string;
  token: string;
  /** The email isn't sent after this. */
  expiresAt: string;
}

export interface BackInStockEmailJob {
  userId: string;
  productId: string;
  /** Already deleted; used as the email's idempotency key. */
  subscriptionId: string;
}

export interface NewBookEmailJob {
  userId: string;
  productId: string;
  newBook: true;
}

export interface WishlistAlertEmailJob {
  wishlistAlert: "restock" | "price";
  userId: string;
  wishlistId: string;
  productId: string;
  fromCents?: number;
  toCents?: number;
  /** Set when queued, so the idempotency key is stable across retries. */
  at?: number;
}

/**
 * Like an account email's token, the raw code only exists in this job: delayed until the
 * delivery day, removed once sent, never logged.
 */
export interface GiftCardEmailJob {
  giftCardId: string;
  code: string;
}

/**
 * `key` separates notices about the same row (one per tracking event or return status);
 * the job id includes it so each notice goes out once.
 */
export interface NoticeEmailJob {
  notice: "tracking" | "return" | "support";
  refId: string;
  key: string;
}

export type EmailJobData =
  | { orderId: string }
  | { productId: string }
  | AccountEmailJob
  | BackInStockEmailJob
  | NewBookEmailJob
  | WishlistAlertEmailJob
  | GiftCardEmailJob
  | NoticeEmailJob;

/**
 * Removed once sent or finally failed, because they carry a live token. All retries fit
 * inside the 30-minute reset link.
 */
export const ACCOUNT_EMAIL_OPTIONS = {
  attempts: 4,
  backoff: { type: "exponential", delay: 60_000 },
  removeOnComplete: true,
  removeOnFail: true,
} as const;

/** From the token's hash, never the token. */
export const accountEmailJobId = (name: EmailJobName, token: string) =>
  `email-${name}-${createHash("sha256").update(token).digest("hex").slice(0, 32)}`;

/**
 * Deterministic, so a duplicate webhook or retried step never sends a second email. BullMQ
 * forbids ":" in ids.
 */
export const emailJobId = (name: EmailJobName, orderId: string) => `email-${name}-${orderId}`;

/**
 * Throws when Redis is unreachable; callers are after-commit steps, which log it.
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
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, { orderId }, { jobId: emailJobId(name, orderId) }),
    );
  }

  /** Once per `occurrence` (e.g. one low-stock crossing). */
  async enqueueForProduct(
    name: EmailJobName,
    productId: string,
    occurrence: string,
  ): Promise<void> {
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, { productId }, { jobId: `email-${name}-${productId}-${occurrence}` }),
    );
  }

  async enqueueAccountEmail(
    name: typeof EMAIL_JOBS.verifyEmail | typeof EMAIL_JOBS.passwordReset,
    job: AccountEmailJob,
  ): Promise<void> {
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, job, {
        ...ACCOUNT_EMAIL_OPTIONS,
        jobId: accountEmailJobId(name, job.token),
      }),
    );
  }

  /**
   * Keyed by subscription id. Throws when Redis is unreachable, so the caller's transaction
   * keeps the subscriptions.
   */
  async enqueueBackInStock(notices: readonly BackInStockEmailJob[]): Promise<void> {
    if (notices.length === 0) return;
    await addWhenReachable(this.bull, () =>
      this.bull.addBulk(
        notices.map(({ subscriptionId, userId, productId }) => ({
          name: EMAIL_JOBS.backInStock,
          data: { userId, productId, subscriptionId },
          opts: { jobId: `email-${EMAIL_JOBS.backInStock}-${subscriptionId}` },
        })),
      ),
    );
  }

  /**
   * Keyed by follower and edition. Throws when Redis is unreachable, so the book stays
   * unannounced for the next check.
   */
  async enqueueNewBook(notices: readonly Omit<NewBookEmailJob, "newBook">[]): Promise<void> {
    if (notices.length === 0) return;
    await addWhenReachable(this.bull, () =>
      this.bull.addBulk(
        notices.map(({ userId, productId }) => ({
          name: EMAIL_JOBS.newBook,
          data: { userId, productId, newBook: true as const },
          opts: { jobId: `email-${EMAIL_JOBS.newBook}-${productId}-${userId}` },
        })),
      ),
    );
  }

  /**
   * Claimed in the caller's transaction, so the time in the job id only separates one
   * restock from the next. Throws when Redis is unreachable, rolling the claim back.
   */
  async enqueueWishlistAlerts(alerts: readonly WishlistAlertEmailJob[]): Promise<void> {
    if (alerts.length === 0) return;
    const at = Date.now();
    await addWhenReachable(this.bull, () =>
      this.bull.addBulk(
        alerts.map((alert) => ({
          name: EMAIL_JOBS.wishlistAlert,
          data: { ...alert, at },
          opts: {
            jobId: `email-${EMAIL_JOBS.wishlistAlert}-${alert.wishlistId}-${alert.productId}-${alert.wishlistAlert}-${at}`,
          },
        })),
      ),
    );
  }

  /** Keyed by card id, so a retried purchase can't send twice. */
  async enqueueGiftCard(job: GiftCardEmailJob, delayMs: number): Promise<void> {
    const name = EMAIL_JOBS.giftCard;
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, job, {
        ...ACCOUNT_EMAIL_OPTIONS,
        delay: Math.max(0, delayMs),
        jobId: `email-${name}-${job.giftCardId}`,
      }),
    );
  }

  async enqueueNotice(job: NoticeEmailJob): Promise<void> {
    const name = EMAIL_JOBS.customerNotice;
    const key = createHash("sha256").update(job.key).digest("hex").slice(0, 16);
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, job, { jobId: `email-${name}-${job.notice}-${job.refId}-${key}` }),
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
