import { timingSafeEqual } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";
import { amountDue } from "@shelfwise/shared";

import { Signer } from "../../../common/signing.js";
import { AppConfig } from "../../../config/config.module.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import {
  type Authorization,
  type AuthorizationRequest,
  CaptureImpossibleError,
  PaymentGateway,
  PaymentNotRetryableError,
} from "../payment-gateway.js";
import { capturedEvent, demoPaymentIntentId, refundedEvent } from "./demo-events.js";
import { DemoWebhook } from "./demo-webhook.js";

const CAPTURED = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * `{intent}_secret_{HMAC}`, Stripe's format. Nothing is stored: the signature proves the
 * API issued it, so only the browser that got it can confirm the payment.
 */
export class DemoClientSecrets {
  private readonly signer: Signer;

  constructor(secret: string) {
    this.signer = new Signer(secret, "demo-payment-intent");
  }

  for(paymentIntentId: string): string {
    return `${paymentIntentId}_secret_${this.signer.sign(paymentIntentId).slice(0, 32)}`;
  }

  /** Constant-time. */
  verify(clientSecret: string): string | null {
    const match = /^(pi_demo_[0-9a-f]{24})_secret_([0-9a-f]{32})$/.exec(clientSecret);
    if (!match) return null;
    const [, id, signature] = match as unknown as [string, string, string];
    const expected = Buffer.from(this.signer.sign(id).slice(0, 32));
    return timingSafeEqual(expected, Buffer.from(signature)) ? id : null;
  }
}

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
    const order = await this.order(orderId);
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
    const order = await this.order(orderId);
    if (!order) throw new CaptureImpossibleError(paymentIntentId, "missing");
    if (CAPTURED.has(order.status)) return "already-captured";
    if (order.status !== "AUTHORIZED")
      throw new CaptureImpossibleError(paymentIntentId, "canceled");
    this.webhook.deliverLater(capturedEvent(this.facts(paymentIntentId, orderId, order)));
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
    const order = await this.order(orderId);
    if (!order) return;
    this.webhook.deliverLater(
      refundedEvent(this.facts(paymentIntentId, orderId, order), {
        refundKey,
        amountRefundedCents: refundedBeforeCents + amountCents,
      }),
    );
  }

  async refund(paymentIntentId: string, orderId: string): Promise<void> {
    const order = await this.order(orderId);
    if (!order) return;
    this.webhook.deliverLater(refundedEvent(this.facts(paymentIntentId, orderId, order)));
  }

  private order(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, totalCents: true, giftCardCents: true, paymentMethod: true },
    });
  }

  private facts(
    paymentIntentId: string,
    orderId: string,
    order: { totalCents: number; giftCardCents: number; paymentMethod: string | null },
  ) {
    return {
      paymentIntentId,
      orderId,
      amountCents: amountDue(order),
      method: order.paymentMethod ?? "card",
    };
  }
}
