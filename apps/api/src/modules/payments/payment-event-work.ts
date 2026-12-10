import type Stripe from "stripe";

import type { Prisma } from "../../generated/prisma/client.js";
import { isUniqueViolation } from "../../prisma/prisma-errors.js";

type Tx = Prisma.TransactionClient;

export type AfterCommit = () => Promise<void>;

/**
 * Must not call anything outside the database: a network call inside a transaction holds
 * locks and can't be rolled back. Return an after-commit effect instead.
 */
export type EventWork = (tx: Tx, event: Stripe.Event) => Promise<AfterCommit | void>;

export type ProcessResult = "processed" | "duplicate";

export type EventHandlers = Partial<Record<Stripe.Event.Type, EventWork>>;

/** A unique violation on the event id: Stripe sent an event already processed. */
export function isDuplicateEvent(error: unknown): boolean {
  return (
    isUniqueViolation(error) && /StripeEvent|stripe_events/.test(JSON.stringify(error.meta ?? {}))
  );
}
