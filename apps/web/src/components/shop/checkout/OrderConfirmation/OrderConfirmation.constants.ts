import type { OrderStatus } from "@shelfwise/shared";

export const IN_PROGRESS: OrderStatus[] = ["PENDING", "AUTHORIZED"];

export const PAID: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

/** After this, stop polling and say so: the webhook can be late, the email will follow. */
export const GIVE_UP_AFTER_MS = 2 * 60_000;
