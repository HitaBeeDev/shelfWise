import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  amountDue,
  type DemoConfirmResponse,
  type DemoPaymentOutcome,
  expiryValid,
  type ParsedDemoPaymentInput,
  simulateDemoPayment,
} from "@shelfwise/shared";

import type { RequestUser } from "../../../common/request-user.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { PaymentGateway } from "../payment-gateway.js";
import { SavedMethodsService } from "../saved-methods.service.js";
import { DemoGateway } from "./demo.gateway.js";
import { authorizedEvent, failedEvent } from "./demo-events.js";
import { DemoWebhook } from "./demo-webhook.js";

const PAID_ALREADY = new Set(["AUTHORIZED", "PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);

/**
 * The demo's `stripe.confirmPayment()`. The client secret must be one the API signed and
 * its order still PENDING, so a paid order can never be charged again. The outcome goes out
 * as the event Stripe would send, through the webhook's own path. The amount is always read
 * from the order, never from the browser.
 */
@Injectable()
export class DemoPaymentsService {
  private readonly log = new Logger("DemoPayments");

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly webhook: DemoWebhook,
    private readonly savedMethods: SavedMethodsService,
  ) {}

  async confirm(
    user: RequestUser | null,
    input: { clientSecret: string; payment: ParsedDemoPaymentInput },
  ): Promise<DemoConfirmResponse> {
    if (!(this.gateway instanceof DemoGateway)) {
      throw new NotFoundException("The demo payment provider is off on this server.");
    }
    const paymentIntentId = this.gateway.secrets.verify(input.clientSecret);
    if (!paymentIntentId) throw new BadRequestException("This payment link isn't valid.");
    const order = await this.prisma.order.findUnique({
      where: { stripePaymentIntentId: paymentIntentId },
      select: { id: true, number: true, status: true, totalCents: true, giftCardCents: true },
    });
    if (!order) throw new NotFoundException("No order for this payment.");
    if (order.status !== "PENDING") {
      throw new ConflictException(
        PAID_ALREADY.has(order.status)
          ? "This order is paid already."
          : "This order can't be paid any more.",
      );
    }

    const dueCents = amountDue(order);
    const outcome = await this.simulate(user, input.payment, dueCents);
    const facts = {
      paymentIntentId,
      orderId: order.id,
      amountCents: dueCents,
      method: outcome.method,
    };

    if (outcome.status === "requires_action") {
      return { status: "requires_action", message: null, paymentLabel: null };
    }
    if (outcome.status === "failed") {
      await this.webhook.deliverNow(failedEvent(facts, outcome.declineCode, outcome.message));
      return { status: "failed", message: outcome.message, paymentLabel: null };
    }

    // No status change here: the event below moves the order.
    await this.prisma.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { paymentMethod: outcome.method, paymentLabel: outcome.label },
    });
    const wantsToSave =
      "save" in input.payment && input.payment.save === true && outcome.savable !== null;
    if (wantsToSave && user) {
      // A failure to save never fails the payment.
      await this.savedMethods.save(user.id, outcome.savable!).catch((error: unknown) => {
        this.log.warn(`Order ${order.number}: payment method not saved: ${String(error)}`);
      });
    }
    await this.webhook.deliverNow(authorizedEvent(facts));
    this.log.log(`Order ${order.number}: demo payment authorised (${outcome.label})`);
    return { status: "succeeded", message: null, paymentLabel: outcome.label };
  }

  private async simulate(
    user: RequestUser | null,
    payment: ParsedDemoPaymentInput,
    dueCents: number,
  ): Promise<DemoPaymentOutcome> {
    if (payment.method !== "saved") return simulateDemoPayment(payment, dueCents);
    if (!user) throw new UnauthorizedException("Sign in to pay with a saved method.");
    const saved = await this.savedMethods.get(user.id, payment.savedMethodId);
    if (dueCents === 0) {
      return {
        status: "failed",
        method: saved.type,
        declineCode: "nothing_due",
        message: "Nothing is left to pay: your gift cards cover the order.",
      };
    }
    if (
      saved.expMonth !== null &&
      saved.expYear !== null &&
      !expiryValid(saved.expMonth, saved.expYear)
    ) {
      return {
        status: "failed",
        method: saved.type,
        declineCode: "expired_card",
        message: `${saved.label} has expired. Remove it in your account and add a new card.`,
      };
    }
    return { status: "succeeded", method: saved.type, label: saved.label, savable: null };
  }
}
