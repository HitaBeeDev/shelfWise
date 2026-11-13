import { canTransition, type OrderStatus } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

type Tx = Prisma.TransactionClient;

/** Fields that change together with a status (cancel reason, authorisation time, …). */
type WithStatus = Omit<Prisma.OrderUpdateManyMutationInput, "status">;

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
  if (!canTransition(from, to)) throw new IllegalTransitionError(orderId, from, to);
  const { count } = await tx.order.updateMany({
    where: { id: orderId, status: from },
    data: { ...data, status: to },
  });
  if (count !== 1) throw new Error(`Order ${orderId} is no longer ${from}, not moved to ${to}`);
  await tx.orderStatusEvent.create({ data: { orderId, status: to }, select: { id: true } });
}
