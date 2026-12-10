import {
  type BackInStockEmailJob,
  EMAIL_JOBS,
  type NewBookEmailJob,
  type WishlistAlertEmailJob,
} from "./email-job.js";

export function backInStockEmails(notices: readonly BackInStockEmailJob[]) {
  return notices.map(({ subscriptionId, userId, productId }) => ({
    name: EMAIL_JOBS.backInStock,
    data: { userId, productId, subscriptionId },
    opts: { jobId: `email-${EMAIL_JOBS.backInStock}-${subscriptionId}` },
  }));
}

export function newBookEmails(notices: readonly Omit<NewBookEmailJob, "newBook">[]) {
  return notices.map(({ userId, productId }) => ({
    name: EMAIL_JOBS.newBook,
    data: { userId, productId, newBook: true as const },
    opts: { jobId: `email-${EMAIL_JOBS.newBook}-${productId}-${userId}` },
  }));
}

export function wishlistEmails(alerts: readonly WishlistAlertEmailJob[], at: number) {
  return alerts.map((alert) => ({
    name: EMAIL_JOBS.wishlistAlert,
    data: { ...alert, at },
    opts: {
      jobId: `email-${EMAIL_JOBS.wishlistAlert}-${alert.wishlistId}-${alert.productId}-${alert.wishlistAlert}-${at}`,
    },
  }));
}
