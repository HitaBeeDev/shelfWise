import { createHash } from "node:crypto";

import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";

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
  /** To a new account: confirm the email address (link with a one-time token, 24 h). */
  verifyEmail: "verify-email",
  /** To an account: set a new password (link with a one-time token, 30 min). */
  passwordReset: "password-reset",
  /** To a customer who asked: a sold-out book is back in stock (BackInStockService). */
  backInStock: "back-in-stock",
  /** To a follower: a new book by an author they follow is in the shop (NewBookNotices). */
  newBook: "new-book",
  /** To a reader: a book on a wishlist with emails on is back, or its price changed. */
  wishlistAlert: "wishlist-alert",
  /** To a customer: staff answered their special order (SpecialOrdersService). */
  specialOrderAnswer: "special-order-answer",
  /** To a gift card's recipient, on the day the buyer chose (GiftCardsService, 25.8). */
  giftCard: "gift-card",
  /** To a customer: a parcel update, a return update, a support answer (25.9). */
  customerNotice: "customer-notice",
} as const;
export type EmailJobName = (typeof EMAIL_JOBS)[keyof typeof EMAIL_JOBS];

/**
 * An account email's link token (10.1). The database stores only its SHA-256, so the raw
 * token can only reach the worker in the job: it lives in Redis until the email is sent,
 * then the job is deleted (`ACCOUNT_EMAIL_OPTIONS`). Never logged, never in a job id.
 */
export interface AccountEmailJob {
  userId: string;
  token: string;
  /** ISO time the token stops working; the email isn't sent after it. */
  expiresAt: string;
}

/** A back-in-stock notice: this customer, this book (CHECKLIST 15). */
export interface BackInStockEmailJob {
  userId: string;
  productId: string;
  /** The subscription the notice ends (already deleted): the email's idempotency key. */
  subscriptionId: string;
}

/** A new-book notice: this follower, this new edition (CHECKLIST 25.5). */
export interface NewBookEmailJob {
  userId: string;
  productId: string;
  newBook: true;
}

/** A wishlist alert (CHECKLIST 25.6): this entry is back in stock, or its price changed. */
export interface WishlistAlertEmailJob {
  wishlistAlert: "restock" | "price";
  userId: string;
  wishlistId: string;
  /** The entry (its saved edition). */
  productId: string;
  /** Price change: from and to, in cents. */
  fromCents?: number;
  toCents?: number;
  /** When it was claimed (set when queued): the email's idempotency key, stable on retries. */
  at?: number;
}

/** Staff answered a special order (CHECKLIST 25.1). */
export interface SpecialOrderEmailJob {
  specialOrderId: string;
  /** The answer's time: a later answer replaces this one, and this email is skipped. */
  answeredAt: string;
}

/**
 * ★ A gift card's delivery (CHECKLIST 25.8). The database keeps only the code's hash, so
 * the raw code reaches the worker in the job, like an account email's token: delayed until
 * the delivery day, removed once sent (`ACCOUNT_EMAIL_OPTIONS`), never logged.
 */
export interface GiftCardEmailJob {
  giftCardId: string;
  code: string;
}

/**
 * A short service notice (CHECKLIST 25.9). The composer reads the row behind `refId` when
 * it sends; `key` separates notices about the same row (one per tracking event or return
 * status), and the job id is built from all three, so each notice goes out once.
 */
export interface NoticeEmailJob {
  notice: "tracking" | "return" | "support";
  refId: string;
  key: string;
}

/** An email about an order, a book, an account (with its link token), or a notice. */
export type EmailJobData =
  | { orderId: string }
  | { productId: string }
  | AccountEmailJob
  | BackInStockEmailJob
  | NewBookEmailJob
  | WishlistAlertEmailJob
  | SpecialOrderEmailJob
  | GiftCardEmailJob
  | NoticeEmailJob;

/**
 * Account emails carry a live token, so they don't stay in Redis: removed once sent or
 * finally failed. 4 tries, 1 min doubling (1 + 2 + 4 min of waiting): all inside the
 * 30-minute reset link; after that the customer asks for a new link anyway.
 */
export const ACCOUNT_EMAIL_OPTIONS = {
  attempts: 4,
  backoff: { type: "exponential", delay: 60_000 },
  removeOnComplete: true,
  removeOnFail: true,
} as const;

/** The job id for an account email: from the token's hash, never the token. */
export const accountEmailJobId = (name: EmailJobName, token: string) =>
  `email-${name}-${createHash("sha256").update(token).digest("hex").slice(0, 32)}`;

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
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, { orderId }, { jobId: emailJobId(name, orderId) }),
    );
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
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, { productId }, { jobId: `email-${name}-${productId}-${occurrence}` }),
    );
  }

  /**
   * ★ The verification or password-reset email (CHECKLIST 15 / 10.1), for the token just
   * issued. Called by Phase 10's register, resend-verification and forgot-password code.
   */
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
   * Back-in-stock notices, one job per claimed subscription (job id = subscription id, so
   * the same subscription queued twice is one email). Throws when Redis is unreachable:
   * the caller's transaction then keeps the subscriptions.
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
   * New-book notices, one job per follower and edition (job id = both, so a book announced
   * twice is one email each). Throws when Redis is unreachable: the caller's transaction
   * then leaves the book unannounced for the next check.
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
   * Wishlist alerts, one job each. Each is claimed in the caller's transaction (the
   * entry's flag or price changes with it), so the time in the job id only separates one
   * restock from the next. Throws when Redis is unreachable: the claim rolls back.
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

  /** The answer to a special order: one email per answer (job id = request + answer time). */
  async enqueueSpecialOrderAnswer(job: SpecialOrderEmailJob): Promise<void> {
    const name = EMAIL_JOBS.specialOrderAnswer;
    const at = new Date(job.answeredAt).getTime();
    await addWhenReachable(this.bull, () =>
      this.bull.add(name, job, { jobId: `email-${name}-${job.specialOrderId}-${at}` }),
    );
  }

  /**
   * The gift card email, held back `delayMs` (BullMQ delayed job) until the day the buyer
   * picked. One job per card (job id = card id), so a retried purchase can't send twice.
   */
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

  /** A service notice, once per row and key (see NoticeEmailJob). */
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
