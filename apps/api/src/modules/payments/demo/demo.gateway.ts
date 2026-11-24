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

/** Captured already: a repeated capture is done, as with Stripe. */
const CAPTURED = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * The demo client secret: `{intent}_secret_{HMAC}`, Stripe's format. Nothing is stored:
 * the signature proves the API issued it for that PaymentIntent, so only the browser that
 * got it from checkout (or from "retry payment") can confirm the payment.
 */
export class DemoClientSecrets {
  private readonly signer: Signer;

  constructor(secret: string) {
    this.signer = new Signer(secret, "demo-payment-intent");
  }

  for(paymentIntentId: string): string {
    return `${paymentIntentId}_secret_${this.signer.sign(paymentIntentId).slice(0, 32)}`;
  }

  /** The PaymentIntent of a valid client secret, else null (constant-time compare). */
  verify(clientSecret: string): string | null {
    const match = /^(pi_demo_[0-9a-f]{24})_secret_([0-9a-f]{32})$/.exec(clientSecret);
    if (!match) return null;
    const [, id, signature] = match as unknown as [string, string, string];
    const expected = Buffer.from(this.signer.sign(id).slice(0, 32));
    return timingSafeEqual(expected, Buffer.from(signature)) ? id : null;
  }
}

/**
 * ★ PaymentGateway for the demo provider (CHECKLIST 25.8, `PAYMENT_PROVIDER=demo`): no
 * Stripe account, no network, nothing charged. It keeps Stripe's contract so the rest of
 * the shop can't tell the difference:
 *
 * - `authorize` / `resume`: one PaymentIntent per order (`pi_demo_…`) and its client
 *   secret; the browser confirms it at `POST /payments/demo/confirm`
 *   (DemoPaymentsService), which sends `amount_capturable_updated` like Stripe would
 * - `capture`: the capture job's call; the `payment_intent.succeeded` event follows a
 *   moment later and marks the order PAID
 * - `refund`: the admin's cancel of a paid order; `charge.refunded` follows
 * - `cancelAuthorization`: nothing was held at a bank, so nothing to release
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

  /** Nothing is authorised at a bank yet: the next confirm reads the order's amount. */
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
