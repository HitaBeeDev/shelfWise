import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  allowedOrderActions,
  orderActionTarget,
  type OrderStatus,
  type UpdateOrderStatusInput,
} from "@shelfwise/shared";

import { isUuid } from "../../common/uuid.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { OrderTransactions } from "../events/order-transactions.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { recordShipment } from "./after-sales/shipment-record.js";
import { ActionFollowUp, type ActionOutcome } from "./order-actions/action-follow-up.service.js";
import { cancelByAdmin } from "./order-actions/admin-cancel.js";
import { transitionOrder } from "./transition-order.js";

const NOT_FOUND = "No order with that id.";
const VERB = { FULFIL: "fulfilled", SHIP: "shipped", DELIVER: "delivered", CANCEL: "cancelled" };

/**
 * The admin's status actions. Cancelling a paid order refunds it; once SHIPPED a refund
 * waits for the returned copy. Stripe is called inside the transaction with the row
 * locked: if it fails nothing changes, and Stripe's own webhook for the same payment waits
 * for the lock and finds the order already moved. Calls are idempotent per order, so a
 * retried click never refunds twice.
 */
@Injectable()
export class OrderActionsService {
  private readonly log = new Logger("OrderActions");

  constructor(
    private readonly transactions: OrderTransactions,
    private readonly gateway: PaymentGateway,
    private readonly followUp: ActionFollowUp,
  ) {}

  /** Returns the order number; the caller reads the order back. */
  async apply(orderId: string, input: UpdateOrderStatusInput): Promise<string> {
    if (!isUuid(orderId)) throw new NotFoundException(NOT_FOUND);
    const outcome = await this.transactions.run(
      (tx) => this.inTransaction(tx, orderId, input),
      { maxWait: 10_000, timeout: 90_000 }, // room for Stripe's own retries
    );
    await this.followUp.afterCommit(orderId, input, outcome);
    return outcome.number;
  }

  private async inTransaction(
    tx: Prisma.TransactionClient,
    orderId: string,
    input: UpdateOrderStatusInput,
  ): Promise<ActionOutcome> {
    const [order] = await tx.$queryRaw<
      { number: string; status: OrderStatus; stripePaymentIntentId: string | null }[]
    >`
      SELECT number, status::text AS status, stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (!order) throw new NotFoundException(NOT_FOUND);
    const from = order.status;
    if (!allowedOrderActions(from).includes(input.action)) {
      throw new ConflictException(`An order that is ${from} can't be ${VERB[input.action]}.`);
    }
    const to = orderActionTarget(from, input.action);
    let restocked: { id: string; slug: string }[] = [];

    switch (input.action) {
      case "FULFIL":
      case "DELIVER":
        await transitionOrder(tx, orderId, from, to);
        break;
      case "SHIP": {
        // A first part of a split shipment leaves the order FULFILLED.
        const parcel = await recordShipment(tx, orderId, input.trackingNumber, input.itemIds);
        if (!parcel.complete) {
          this.log.log(`Order ${order.number}: part shipped (${input.trackingNumber})`);
          return { number: order.number, from, to: from, restocked };
        }
        await transitionOrder(tx, orderId, from, to, { trackingNumber: input.trackingNumber });
        break;
      }
      case "CANCEL":
        restocked = await cancelByAdmin(
          tx,
          this.gateway,
          this.log,
          { id: orderId, from, to, payment: order.stripePaymentIntentId },
          input,
        );
        break;
    }
    this.log.log(`Order ${order.number}: ${from} → ${to} by admin (${input.action})`);
    return { number: order.number, from, to, restocked };
  }
}
