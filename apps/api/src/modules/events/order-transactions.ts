import { Injectable, Logger } from "@nestjs/common";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import {
  type OrderStatusChange,
  takeStatusChanges,
  trackStatusChanges,
} from "../orders/transition-order.js";
import { AdminEvents } from "./admin-events.js";

type Tx = Prisma.TransactionClient;
type TxOptions = { maxWait?: number; timeout?: number };

/**
 * ★ Every transaction that changes an order's status runs here (CHECKLIST 17). It
 * collects the changes `transitionOrder()` makes, and publishes each as the admin feed's
 * `order.status_changed` **after the commit**: never for a rollback, never before the
 * row is visible to the admin's next request. Whatever triggered the change (a Stripe
 * webhook, the expiry sweep, an admin action), the feed hears about it.
 *
 * Publishing never fails the caller: the data is committed, and an admin who misses an
 * event catches up when their feed reconnects (use-order-feed.ts `onReconnect`).
 */
@Injectable()
export class OrderTransactions {
  private readonly log = new Logger("OrderTransactions");

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: AdminEvents,
  ) {}

  async run<T>(fn: (tx: Tx) => Promise<T>, options?: TxOptions): Promise<T> {
    let used: Tx | undefined;
    const result = await this.prisma.$transaction(async (tx) => {
      used = tx;
      trackStatusChanges(tx);
      return fn(tx);
    }, options);
    if (used) await this.publish(takeStatusChanges(used));
    return result;
  }

  private async publish(changes: OrderStatusChange[]): Promise<void> {
    for (const { orderId, number, from, to, at } of changes) {
      try {
        await this.events.publish({
          name: "order.status_changed",
          payload: { orderId, number, from, to, at },
        });
      } catch (error) {
        this.log.error(`order.status_changed for ${number} not published: ${String(error)}`);
      }
    }
  }
}
