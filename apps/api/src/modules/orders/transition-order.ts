import { canTransition, type OrderStatus } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { releaseGiftCards } from "../payments/gift-cards/gift-card-ledger.js";

type Tx = Prisma.TransactionClient;

/** Fields that change together with a status (cancel reason, authorisation time, …). */
type WithStatus = Omit<Prisma.OrderUpdateManyMutationInput, "status">;

/** One committed-to-be status change, for the admin feed's `order.status_changed`. */
export interface OrderStatusChange {
  orderId: string;
  number: string;
  from: OrderStatus;
  to: OrderStatus;
  /** ISO time, the same as the timeline row's. */
  at: string;
}

/** Statuses in which the customer keeps nothing: their gift card money goes back. */
const ENDS_WITHOUT_KEEPING = new Set<OrderStatus>(["CANCELLED", "EXPIRED", "REFUNDED"]);

/**
 * Status changes per open transaction (the `tx` object is the key). OrderTransactions.run
 * opens the list, transitionOrder() appends, and after the commit the runner takes the
 * list and publishes it. A rolled-back transaction's list is dropped with its `tx`.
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

/** A status change `canTransition()` doesn't allow. A bug, never a customer's mistake. */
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
 * ★ The only way an order's status changes after checkout (CHECKLIST 14.4;
 * order-status-writes.spec.ts fails on any other write). Inside the caller's transaction:
 *
 * 1. `canTransition(from, to)`, else IllegalTransitionError: nothing is written, and the
 *    caller's transaction rolls back (a webhook answers 500, Stripe retries, the log
 *    shows the bug).
 * 2. The conditional update `WHERE id = … AND status = from`: if the order isn't in
 *    `from` any more (it changed after the caller read it), that is an error too.
 * 3. The event for the timeline (`order_status_events`), in the same transaction.
 * 4. An order that ends without being kept (CANCELLED, EXPIRED, REFUNDED) gives the gift
 *    card money it took back to the cards (CHECKLIST 25.8), in the same transaction, so
 *    no path that ends an order can forget it.
 * 5. The change is recorded on the transaction; OrderTransactions.run publishes it as
 *    `order.status_changed` after the commit (never on a rollback). Called outside that
 *    runner, this throws (UntrackedTransactionError) before writing anything.
 *
 * Callers still decide what a repeat means (a second webhook for the same payment is a
 * no-op, not an error): they lock and read the order first and only call this for a
 * real change.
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
    select: { at: true, order: { select: { number: true } } },
  });
  if (ENDS_WITHOUT_KEEPING.has(to)) await releaseGiftCards(tx, orderId);
  changes.push({ orderId, number: event.order.number, from, to, at: event.at.toISOString() });
}
