import { UnrecoverableError } from "bullmq";

import {
  type AccountEmailJob,
  type BackInStockEmailJob,
  type EmailJobData,
  type GiftCardEmailJob,
  type NewBookEmailJob,
  type NoticeEmailJob,
  type WishlistAlertEmailJob,
} from "../queues/email-job.js";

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
