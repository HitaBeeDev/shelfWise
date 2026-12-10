import { createHash } from "node:crypto";

import {
  type AccountEmailJob,
  EMAIL_JOBS,
  type EmailJobName,
  type GiftCardEmailJob,
  type NoticeEmailJob,
} from "./email-job.js";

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

export function orderEmail(name: EmailJobName, orderId: string) {
  return { name, data: { orderId }, opts: { jobId: emailJobId(name, orderId) } };
}

export function productEmail(name: EmailJobName, productId: string, occurrence: string) {
  return {
    name,
    data: { productId },
    opts: { jobId: `email-${name}-${productId}-${occurrence}` },
  };
}

export function accountEmail(name: EmailJobName, job: AccountEmailJob) {
  return {
    name,
    data: job,
    opts: { ...ACCOUNT_EMAIL_OPTIONS, jobId: accountEmailJobId(name, job.token) },
  };
}

export function giftCardEmail(job: GiftCardEmailJob, delayMs: number) {
  const name = EMAIL_JOBS.giftCard;
  return {
    name,
    data: job,
    opts: {
      ...ACCOUNT_EMAIL_OPTIONS,
      delay: Math.max(0, delayMs),
      jobId: `email-${name}-${job.giftCardId}`,
    },
  };
}

export function noticeEmail(job: NoticeEmailJob) {
  const name = EMAIL_JOBS.customerNotice;
  const key = createHash("sha256").update(job.key).digest("hex").slice(0, 16);
  return { name, data: job, opts: { jobId: `email-${name}-${job.notice}-${job.refId}-${key}` } };
}
