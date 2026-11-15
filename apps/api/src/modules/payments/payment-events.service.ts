import { Injectable, Logger } from "@nestjs/common";
import type Stripe from "stripe";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { OrderTransactions } from "../events/order-transactions.js";
import { AuthorizedPaymentHandler } from "./authorized-payment.handler.js";
import { CapturedPaymentHandler } from "./captured-payment.handler.js";
import { EndedPaymentHandler } from "./ended-payment.handler.js";
import { RefundedPaymentHandler } from "./refunded-payment.handler.js";

type Tx = Prisma.TransactionClient;

/** Runs after the transaction committed: calls to Stripe, queues, emails. */
export type AfterCommit = () => Promise<void>;

/**
 * The database work for one event, inside the event's transaction. It may return an
 * after-commit effect; it must not call anything outside the database itself (a network
 * call inside a transaction holds locks and can't be rolled back).
 */
export type EventWork = (tx: Tx, event: Stripe.Event) => Promise<AfterCommit | void>;

export type ProcessResult = "processed" | "duplicate";

/** Event types with a handler. Filled in by the payment lifecycle items (CHECKLIST 14.2). */
export type EventHandlers = Partial<Record<Stripe.Event.Type, EventWork>>;

function isDuplicateEvent(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    // The classic engine names the model, driver adapters the table or constraint.
    /StripeEvent|stripe_events/.test(JSON.stringify(error.meta ?? {}))
  );
}

/**
 * ★ Webhook idempotency, retry-safe (CHECKLIST 14.2). Every handled event runs through
 * `processOnce()`:
 *
 * 1. One transaction: insert the event id into `stripe_events`, then the event's work.
 * 2. The id is already there (unique violation) → it was processed: do nothing, 2xx.
 * 3. The work throws → the whole transaction rolls back, **event id included** → the
 *    webhook answers 500 → Stripe retries, and the retry does the work again from scratch.
 *    (Recording the id first and working after would turn a crash halfway into an order
 *    that stays unpaid forever: the retry would be ignored as a duplicate.)
 * 4. Two deliveries at once: the second insert waits on the first transaction's row lock;
 *    if that commits, the second is a duplicate; if it rolls back, the second does the work.
 * 5. After commit: the work's side effects outside the database. These can't be retried
 *    through Stripe any more (the id is recorded), so a failure is logged as an error and
 *    each effect needs its own backstop (the capture job retries; stale AUTHORIZED and
 *    PENDING orders are swept, CHECKLIST 14.3).
 */
@Injectable()
export class PaymentEventsService {
  private readonly log = new Logger("PaymentEvents");
  private readonly handlers: EventHandlers;

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactions: OrderTransactions,
    authorized: AuthorizedPaymentHandler,
    captured: CapturedPaymentHandler,
    ended: EndedPaymentHandler,
    refunded: RefundedPaymentHandler,
  ) {
    this.handlers = {
      "payment_intent.amount_capturable_updated": (tx, event) => authorized.work(tx, event),
      "payment_intent.succeeded": (tx, event) => captured.work(tx, event),
      "payment_intent.payment_failed": (tx, event) => ended.failed(tx, event),
      "payment_intent.canceled": (tx, event) => ended.canceled(tx, event),
      "charge.refunded": (tx, event) => refunded.work(tx, event),
    };
  }

  /** Webhook entry: the handler for this type, or acknowledge and ignore it. */
  async handle(event: Stripe.Event): Promise<ProcessResult | "ignored"> {
    const work = this.handlers[event.type];
    if (!work) {
      this.log.log(`${event.type} ${event.id}: no handler, ignored`);
      return "ignored";
    }
    return this.processOnce(event, work);
  }

  async processOnce(event: Stripe.Event, work: EventWork): Promise<ProcessResult> {
    let afterCommit: AfterCommit | void;
    try {
      // OrderTransactions: the status changes a handler makes reach the admin feed after
      // the commit (order.status_changed).
      afterCommit = await this.transactions.run(async (tx) => {
        await tx.stripeEvent.create({
          data: { id: event.id, type: event.type },
          select: { id: true },
        });
        return work(tx, event);
      });
    } catch (error) {
      if (isDuplicateEvent(error)) {
        this.log.log(`${event.type} ${event.id}: already processed`);
        return "duplicate";
      }
      throw error; // rolled back, event id included: the 500 makes Stripe retry
    }
    if (afterCommit) {
      try {
        await afterCommit();
      } catch (error) {
        this.log.error(
          `${event.type} ${event.id}: committed, but the after-commit step failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return "processed";
  }
}
