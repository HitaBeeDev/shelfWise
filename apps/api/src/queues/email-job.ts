import { QUEUES } from "./queues.js";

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
