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

export type AfterCommit = () => Promise<void>;

/**
 * Must not call anything outside the database: a network call inside a transaction holds
 * locks and can't be rolled back. Return an after-commit effect instead.
 */
export type EventWork = (tx: Tx, event: Stripe.Event) => Promise<AfterCommit | void>;

export type ProcessResult = "processed" | "duplicate";

export type EventHandlers = Partial<Record<Stripe.Event.Type, EventWork>>;

function isDuplicateEvent(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    /StripeEvent|stripe_events/.test(JSON.stringify(error.meta ?? {}))
  );
}

/**
 * Webhook idempotency. The event id is inserted in the same transaction as the work, so a
 * failure rolls back the id too and Stripe's retry redoes the work. Recording the id first
 * would turn a crash halfway into an order that stays unpaid forever. Concurrent
 * deliveries serialise on the id's row lock. After-commit effects can't be retried through
 * Stripe, so each needs its own backstop (capture retries, sweeps).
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
      // So status changes reach the admin feed after the commit.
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
      throw error; // the event id rolled back too, so Stripe's retry redoes the work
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
