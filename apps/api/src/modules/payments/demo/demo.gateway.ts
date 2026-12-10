import { Injectable, Logger } from "@nestjs/common";

import { AppConfig } from "../../../config/config.module.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import {
  type Authorization,
  type AuthorizationRequest,
  CaptureImpossibleError,
  PaymentGateway,
  PaymentNotRetryableError,
} from "../payment-gateway.js";
import { DemoClientSecrets } from "./demo-client-secrets.js";
import { capturedEvent, demoPaymentIntentId, refundedEvent } from "./demo-events.js";
import { demoFacts, demoOrder } from "./demo-orders.js";
import { DemoWebhook } from "./demo-webhook.js";

const CAPTURED = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * Keeps Stripe's contract and event timing so the rest of the shop can't tell the
 * difference. Nothing is held at a bank, so cancelling an authorisation is a no-op.
 */
@Injectable()
export class DemoGateway extends PaymentGateway {
  override readonly provider = "demo" as const;
  private readonly log = new Logger("DemoGateway");
  readonly secrets: DemoClientSecrets;

  constructor(
    config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly webhook: DemoWebhook,
  ) {
    super();
    this.secrets = new DemoClientSecrets(config.env.COOKIE_SECRET);
  }

  authorize(request: AuthorizationRequest): Promise<Authorization> {
    const paymentIntentId = demoPaymentIntentId(request.orderId);
    return Promise.resolve({ paymentIntentId, clientSecret: this.secrets.for(paymentIntentId) });
  }

  async resume(paymentIntentId: string, orderId: string): Promise<Authorization> {
    const order = await demoOrder(this.prisma, orderId);
    if (order?.status !== "PENDING") throw new PaymentNotRetryableError(order?.status ?? "gone");
    return { paymentIntentId, clientSecret: this.secrets.for(paymentIntentId) };
  }

  cancelAuthorization(paymentIntentId: string, orderId: string): Promise<void> {
    this.log.log(`Order ${orderId}: ${paymentIntentId} released (demo: nothing was held)`);
    return Promise.resolve();
  }

  async capture(
    paymentIntentId: string,
    orderId: string,
  ): Promise<"captured" | "already-captured"> {
    const order = await demoOrder(this.prisma, orderId);
    if (!order) throw new CaptureImpossibleError(paymentIntentId, "missing");
    if (CAPTURED.has(order.status)) return "already-captured";
    if (order.status !== "AUTHORIZED")
      throw new CaptureImpossibleError(paymentIntentId, "canceled");
    this.webhook.deliverLater(capturedEvent(demoFacts(paymentIntentId, orderId, order)));
    return "captured";
  }

  /** The next confirm reads the order's amount. */
  updateAmount(): Promise<void> {
    return Promise.resolve();
  }

  async refundAmount(
    paymentIntentId: string,
    orderId: string,
    amountCents: number,
    refundKey: string,
    refundedBeforeCents: number,
  ): Promise<void> {
    const order = await demoOrder(this.prisma, orderId);
    if (!order) return;
    this.webhook.deliverLater(
      refundedEvent(demoFacts(paymentIntentId, orderId, order), {
        refundKey,
        amountRefundedCents: refundedBeforeCents + amountCents,
      }),
    );
  }

  async refund(paymentIntentId: string, orderId: string): Promise<void> {
    const order = await demoOrder(this.prisma, orderId);
    if (!order) return;
    this.webhook.deliverLater(refundedEvent(demoFacts(paymentIntentId, orderId, order)));
  }
}
