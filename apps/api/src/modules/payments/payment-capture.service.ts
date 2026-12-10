import { Injectable, Logger } from "@nestjs/common";
import { UnrecoverableError } from "bullmq";

import { PrismaService } from "../../prisma/prisma.service.js";
import { CaptureImpossibleError, PaymentGateway } from "./payment-gateway.js";

export type CaptureOutcome = "captured" | "already-captured" | `skipped: ${string}`;

const ALREADY_PAID = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * Captures only AUTHORIZED orders, idempotent per order. The order becomes PAID through
 * the `payment_intent.succeeded` webhook, not here, so the webhook stays the one source of
 * truth. A capture that can never succeed fails the job for good, for the admin.
 */
@Injectable()
export class PaymentCapture {
  private readonly log = new Logger("PaymentJobs");

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
  ) {}

  async capture(orderId: string): Promise<CaptureOutcome> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, stripePaymentIntentId: true, totalCents: true, giftCardCents: true },
    });
    if (!order) throw new UnrecoverableError(`No order ${orderId} to capture`);
    if (ALREADY_PAID.has(order.status)) return "already-captured";
    if (order.status !== "AUTHORIZED" || !order.stripePaymentIntentId) {
      // Never take money for an order whose stock isn't reserved.
      this.log.warn(`Order ${orderId} is ${order.status}: not captured`);
      return `skipped: ${order.status}`;
    }
    try {
      // Lines cancelled after authorisation aren't charged.
      const result = await this.gateway.capture(
        order.stripePaymentIntentId,
        orderId,
        order.totalCents - order.giftCardCents,
      );
      this.log.log(`Order ${orderId}: ${result}`);
      return result;
    } catch (error) {
      if (error instanceof CaptureImpossibleError) {
        this.log.error(`Order ${orderId} can't be captured (${error.status}): needs the admin`);
        throw new UnrecoverableError(error.message);
      }
      throw error;
    }
  }
}
