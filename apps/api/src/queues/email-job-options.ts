import { createHash } from "node:crypto";

import {
  EMAIL_JOBS,
  type EmailJobName,
  type GiftCardEmailJob,
  type NoticeEmailJob,
} from "./email-job.js";

/** Removed once sent or finally failed, because the job carries the raw code. */
export const GIFT_CARD_EMAIL_OPTIONS = {
  attempts: 4,
  backoff: { type: "exponential", delay: 60_000 },
  removeOnComplete: true,
  removeOnFail: true,
} as const;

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

export function giftCardEmail(job: GiftCardEmailJob, delayMs: number) {
  const name = EMAIL_JOBS.giftCard;
  return {
    name,
    data: job,
    opts: {
      ...GIFT_CARD_EMAIL_OPTIONS,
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
