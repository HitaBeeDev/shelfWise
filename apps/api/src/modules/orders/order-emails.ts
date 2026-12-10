import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { OrderStatus } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";
import { EmailJobs } from "../../mail/email.jobs.js";
import { orderIdOf } from "../../mail/email-job-payload.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderOrderConfirmation } from "../../mail/templates/order-confirmation.js";
import { renderOrderShipped } from "../../mail/templates/order-shipped.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS } from "../../queues/email-job.js";
import { InvoicesService } from "./invoice/invoices.service.js";
import { OrdersService } from "./orders.service.js";
import { PURCHASED_STATUSES } from "./purchased-statuses.js";

const CONFIRMABLE = new Set<OrderStatus>(PURCHASED_STATUSES);

export const orderPageUrl = (origin: string, number: string) =>
  `${origin}/account/orders/${encodeURIComponent(number)}`;

export const invoicePageUrl = (origin: string, number: string, token: string) =>
  `${origin}/invoice/${encodeURIComponent(number)}?token=${encodeURIComponent(token)}`;

/**
 * Composed when the job runs, so the email shows the order as it is then.
 */
@Injectable()
export class OrderEmails implements OnModuleInit {
  constructor(
    private readonly emails: EmailJobs,
    private readonly orders: OrdersService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly invoices: InvoicesService,
  ) {}

  onModuleInit(): void {
    this.emails.register(EMAIL_JOBS.orderConfirmation, (d) => this.confirmation(orderIdOf(d)));
    this.emails.register(EMAIL_JOBS.orderShipped, (d) => this.shipped(orderIdOf(d)));
  }

  /**
   * Skipped if the order was refunded or never paid before the job ran.
   */
  async confirmation(orderId: string): Promise<MailMessage | null> {
    const target = await this.target(orderId);
    if (!target || !CONFIRMABLE.has(target.status)) return null;
    const order = await this.orders.getById(orderId);
    const invoiceUrl = invoicePageUrl(
      this.config.env.WEB_ORIGIN[0]!,
      order.number,
      this.invoices.invoiceToken(orderId),
    );
    const email = await renderOrderConfirmation({
      order,
      invoiceUrl,
      ...this.links(target, order.number),
    });
    return { to: order.email, ...email, idempotencyKey: `order-confirmation/${orderId}` };
  }

  /**
   * Only while still SHIPPED; after delivery or a refund the news is out of date.
   */
  async shipped(orderId: string): Promise<MailMessage | null> {
    const target = await this.target(orderId);
    if (target?.status !== "SHIPPED") return null;
    const order = await this.orders.getById(orderId);
    const { trackingNumber } = order;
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
    return { shopUrl, orderUrl: target.userId ? orderPageUrl(shopUrl, number) : null };
  }
}
