import {
  BadGatewayException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  allowedOrderActions,
  cacheTags,
  orderActionTarget,
  type OrderStatus,
  type UpdateOrderStatusInput,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";
import { InventoryQueue } from "../../queues/inventory.queue.js";
import { OrderTransactions } from "../events/order-transactions.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { restockOrder } from "../payments/restock.js";
import { recordShipment } from "./after-sales/shipment-record.js";
import { transitionOrder } from "./transition-order.js";

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND = "No order with that id.";

interface Outcome {
  number: string;
  from: OrderStatus;
  to: OrderStatus;
  restocked: { id: string; slug: string }[];
}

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
    private readonly cache: CacheInvalidationService,
    private readonly emails: EmailQueue,
    private readonly inventory: InventoryQueue,
  ) {}

  /** Returns the order number; the caller reads the order back. */
  async apply(orderId: string, input: UpdateOrderStatusInput): Promise<string> {
    if (!UUID.test(orderId)) throw new NotFoundException(NOT_FOUND);
    const outcome = await this.transactions.run(
      (tx) => this.inTransaction(tx, orderId, input),
      { maxWait: 10_000, timeout: 90_000 }, // room for Stripe's own retries
    );
    await this.afterCommit(orderId, input, outcome);
    return outcome.number;
  }

  private async inTransaction(
    tx: Tx,
    orderId: string,
    input: UpdateOrderStatusInput,
  ): Promise<Outcome> {
    const [order] = await tx.$queryRaw<
      { number: string; status: OrderStatus; stripePaymentIntentId: string | null }[]
    >`
      SELECT number, status::text AS status, stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (!order) throw new NotFoundException(NOT_FOUND);
    const from = order.status;
    if (!allowedOrderActions(from).includes(input.action)) {
      throw new ConflictException(`An order that is ${from} can't be ${verb(input.action)}.`);
    }
    const to = orderActionTarget(from, input.action);
    const payment = order.stripePaymentIntentId;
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
        if (to === "REFUNDED") {
          if (!payment) throw new Error(`Order ${orderId} is ${from} without a payment`);
          await this.atStripe(orderId, "refund", () => this.gateway.refund(payment, orderId));
          await transitionOrder(tx, orderId, from, to);
        } else {
          if (payment) {
            await this.atStripe(orderId, "release", () =>
              this.gateway.cancelAuthorization(payment, orderId),
            );
          }
          await transitionOrder(tx, orderId, from, to, { cancelReason: input.reason });
        }
        // PENDING never took copies; AUTHORIZED, PAID and FULFILLED still hold theirs.
        if (from !== "PENDING") restocked = await restockOrder(tx, orderId);
        break;
    }
    this.log.log(`Order ${order.number}: ${from} → ${to} by admin (${input.action})`);
    return { number: order.number, from, to, restocked };
  }

  /**
   * A failure rolls back the transaction and answers 502 so the admin can retry.
   */
  private async atStripe(orderId: string, what: string, call: () => Promise<void>) {
    try {
      await call();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.log.error(`Order ${orderId}: Stripe ${what} failed: ${String(error)}`);
      // The client only sees the generic 5xx message; the log has this.
      throw new BadGatewayException(`Stripe ${what} failed; order ${orderId} unchanged`);
    }
  }

  /** Independent steps, so one failing doesn't stop the others. */
  private async afterCommit(
    orderId: string,
    input: UpdateOrderStatusInput,
    { number, restocked, to }: Outcome,
  ): Promise<void> {
    const steps: Promise<unknown>[] = [];
    if (restocked.length > 0) {
      steps.push(
        this.cache.invalidate([cacheTags.books, ...restocked.map((b) => cacheTags.book(b.slug))]),
        this.inventory.enqueueStockCheck(restocked.map((b) => b.id)),
      );
    }
    // Sent with the last parcel; it lists every parcel's tracking.
    if (input.action === "SHIP" && to === "SHIPPED") {
      steps.push(this.emails.enqueue(EMAIL_JOBS.orderShipped, orderId));
    }
    for (const result of await Promise.allSettled(steps)) {
      if (result.status === "rejected") {
        this.log.error(`Order ${number}: after ${input.action}: ${String(result.reason)}`);
      }
    }
  }
}

function verb(action: UpdateOrderStatusInput["action"]): string {
  return { FULFIL: "fulfilled", SHIP: "shipped", DELIVER: "delivered", CANCEL: "cancelled" }[
    action
  ];
}
