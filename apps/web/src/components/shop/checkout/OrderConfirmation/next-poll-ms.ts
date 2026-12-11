import type { OrderStatus } from "@shelfwise/shared";

import { IN_PROGRESS } from "./OrderConfirmation.constants";

export const POLL_MS = 1500;

/**
 * Keeps asking while PENDING because the webhook can arrive after the redirect.
 */
export function nextPollMs(status: OrderStatus | undefined, gaveUp: boolean): number | false {
  if (gaveUp) return false;
  if (status === undefined || IN_PROGRESS.includes(status)) return POLL_MS;
  return false;
}
