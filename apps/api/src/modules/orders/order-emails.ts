import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { OrderStatus } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";
import { EmailJobs, orderIdOf } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderOrderConfirmation } from "../../mail/templates/order-confirmation.js";
import { renderOrderShipped } from "../../mail/templates/order-shipped.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS } from "../../queues/email.queue.js";
import { OrderPaymentService } from "./order-payment.service.js";
import { OrdersService } from "./orders.service.js";

/** Paid and still going ahead: a confirmation still makes sense. */
const CONFIRMABLE = new Set<OrderStatus>(["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);

/** The website's order page (apps/web `routes.accountOrder`). */
export const orderPageUrl = (origin: string, number: string) =>
  `${origin}/account/orders/${encodeURIComponent(number)}`;

/** The website's invoice download (apps/web `app/invoice/[number]`), signed for guests. */
export const invoicePageUrl = (origin: string, number: string, token: string) =>
  `${origin}/invoice/${encodeURIComponent(number)}?token=${encodeURIComponent(token)}`;

/**
 * ★ The customer's order emails (CHECKLIST 15: confirmation, shipping update), composed in the worker when the job runs:
 * the order is read then, so the email shows the order as it is. Registered with
 * EmailJobs (src/mail) on startup.
 */
@Injectable()
export class OrderEmails implements OnModuleInit {
  constructor(
    private readonly emails: EmailJobs,
    private readonly orders: OrdersService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly payments: OrderPaymentService,
  ) {}

  onModuleInit(): void {
    this.emails.register(EMAIL_JOBS.orderConfirmation, (d) => this.confirmation(orderIdOf(d)));
    this.emails.register(EMAIL_JOBS.orderShipped, (d) => this.shipped(orderIdOf(d)));
  }

  /**
   * To the address given at checkout. Skipped when the order was refunded (or never paid)
   * before the job ran: a "thank you" for a refunded order would only confuse.
   */
  async confirmation(orderId: string): Promise<MailMessage | null> {
    const target = await this.target(orderId);
    if (!target || !CONFIRMABLE.has(target.status)) return null;
    const order = await this.orders.getById(orderId);
    const invoiceUrl = invoicePageUrl(
      this.config.env.WEB_ORIGIN[0]!,
      order.number,
      this.payments.invoiceToken(orderId),
    );
    const email = await renderOrderConfirmation({
      order,
      invoiceUrl,
      ...this.links(target, order.number),
    });
    return { to: order.email, ...email, idempotencyKey: `order-confirmation/${orderId}` };
  }

  /**
   * "On its way", with the tracking number. Only while the order is still SHIPPED: if it
   * was delivered or refunded before the job ran, the news is out of date.
   */
  async shipped(orderId: string): Promise<MailMessage | null> {
    const target = await this.target(orderId);
    if (target?.status !== "SHIPPED") return null;
    const order = await this.orders.getById(orderId);
    const { trackingNumber } = order;
    // SHIPPED always has one (the ship action requires it); never send an empty one.
    if (!trackingNumber) return null;
    const email = await renderOrderShipped({
      order: { ...order, trackingNumber },
      ...this.links(target, order.number),
    });
    return { to: order.email, ...email, idempotencyKey: `order-shipped/${orderId}` };
  }

  private target(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      select: { userId: true, status: true },
    });
  }

  private links(target: { userId: string | null }, number: string) {
    const shopUrl = this.config.env.WEB_ORIGIN[0]!;
    // Guests have no account page to open; the email itself is their record.
    return { shopUrl, orderUrl: target.userId ? orderPageUrl(shopUrl, number) : null };
  }
}
