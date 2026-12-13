import { canTransition, type OrderStatus } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { releaseGiftCards } from "../payments/gift-cards/gift-card-ledger.js";

type Tx = Prisma.TransactionClient;

type WithStatus = Omit<Prisma.OrderUpdateManyMutationInput, "status">;

export interface OrderStatusChange {
  orderId: string;
  number: string;
  from: OrderStatus;
  to: OrderStatus;
  at: string;
}

const ENDS_WITHOUT_KEEPING = new Set<OrderStatus>(["CANCELLED", "EXPIRED", "REFUNDED"]);

/**
 * Keyed by the transaction object, so a rolled-back transaction's changes are dropped with
 * it and only committed changes reach the admin feed.
 */
const pendingChanges = new WeakMap<object, OrderStatusChange[]>();

export function trackStatusChanges(tx: object): void {
  pendingChanges.set(tx, []);
}

export function takeStatusChanges(tx: object): OrderStatusChange[] {
  const changes = pendingChanges.get(tx) ?? [];
  pendingChanges.delete(tx);
  return changes;
}

export class UntrackedTransactionError extends Error {
  constructor() {
    super(
      "transitionOrder() must run inside OrderTransactions.run(): it publishes the admin " +
        "feed's order.status_changed after the commit",
    );
  }
}

/** Always a bug, never a customer's mistake. */
export class IllegalTransitionError extends Error {
  constructor(
    readonly orderId: string,
    readonly from: OrderStatus,
    readonly to: OrderStatus,
  ) {
    super(`Order ${orderId}: ${from} → ${to} is not an allowed status change`);
  }
}

/**
 * The only way an order's status changes after checkout (order-status-writes.spec.ts).
 * The update is conditional on the expected `from` status, the timeline event and any gift
 * card release happen in the same transaction so no path can forget them, and the change
 * is published only after commit. Callers decide what a repeat means: they lock and read
 * the order first and only call this for a real change.
 */
export async function transitionOrder(
  tx: Tx,
  orderId: string,
  from: OrderStatus,
  to: OrderStatus,
  data: WithStatus = {},
): Promise<void> {
  const changes = pendingChanges.get(tx);
  if (!changes) throw new UntrackedTransactionError();
  if (!canTransition(from, to)) throw new IllegalTransitionError(orderId, from, to);
  const { count } = await tx.order.updateMany({
    where: { id: orderId, status: from },
    data: { ...data, status: to },
  });
  if (count !== 1) throw new Error(`Order ${orderId} is no longer ${from}, not moved to ${to}`);
  const event = await tx.orderStatusEvent.create({
    data: { orderId, status: to },
    select: { at: true, order: { select: { number: true, isDemo: true } } },
  });
  if (ENDS_WITHOUT_KEEPING.has(to)) await releaseGiftCards(tx, orderId);
  // Demo visitors' orders stay out of the admin feed.
  if (event.order.isDemo) return;
  changes.push({ orderId, number: event.order.number, from, to, at: event.at.toISOString() });
}
