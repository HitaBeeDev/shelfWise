import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { type Order, orderChangeWindow } from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import { OrderTransactions } from "../../../events/order-transactions.js";
import { restockOrder } from "../../../payments/restock.js";
import { OrdersService } from "../../orders.service.js";
import { transitionOrder } from "../../transition-order.js";
import { ChangeFollowUp } from "./change-follow-up.service.js";
import { cancelLine } from "./line-cancellation.js";
import { lockOwnOrder, type NewAmount } from "./locked-order.js";

/**
 * Customer cancellations under the row lock, by `orderChangeWindow()`. Cancelling is only
 * allowed before capture, so no refund is ever needed: a PENDING PaymentIntent gets the
 * new amount, an AUTHORIZED one is later captured for less.
 */
@Injectable()
export class OrderCancellationService {
  private readonly log = new Logger("OrderChanges");

  constructor(
    private readonly transactions: OrderTransactions,
    private readonly orders: OrdersService,
    private readonly followUp: ChangeFollowUp,
  ) {}

  async cancel(user: RequestUser, number: string, itemId?: string): Promise<Order> {
    let release: string | null = null;
    let newAmount: NewAmount | null = null;
    let restocked: { id: string; slug: string }[] = [];
    const orderId = await this.transactions.run(async (tx) => {
      const order = await lockOwnOrder(tx, user, number);
      if (!orderChangeWindow(order.status).canCancel) {
        throw new ConflictException(
          orderChangeWindow(order.status).reason ?? "This order can't be cancelled.",
        );
      }
      const lines = await tx.orderItem.findMany({
        where: { orderId: order.id },
        select: { id: true, productId: true, title: true, quantity: true, unitPriceCents: true },
      });
      const line = itemId ? lines.find((l) => l.id === itemId) : undefined;
      if (itemId && !line) throw new NotFoundException("That line isn't on this order.");

      if (!line || lines.length === 1) {
        if (order.status === "AUTHORIZED") restocked = await restockOrder(tx, order.id);
        await transitionOrder(tx, order.id, order.status, "CANCELLED", {
          cancelReason: "CUSTOMER_REQUEST",
        });
        release = order.stripePaymentIntentId;
        return order.id;
      }
      ({ restocked, newAmount } = await cancelLine(tx, order, line));
      this.log.log(`Order ${number}: line "${line.title}" cancelled by the customer`);
      return order.id;
    });

    // Payment provider calls never run inside a transaction.
    await this.followUp.afterCommit(orderId, release, newAmount, restocked);
    return this.orders.getById(orderId);
  }
}
