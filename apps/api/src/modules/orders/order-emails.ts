import { Injectable, type OnModuleInit } from "@nestjs/common";
import type { OrderStatus } from "@shelfwise/shared";

import { AppConfig } from "../../config/config.module.js";
import { EmailJobs } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderOrderConfirmation } from "../../mail/templates/order-confirmation.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS } from "../../queues/email.queue.js";
import { OrdersService } from "./orders.service.js";

/** Paid and still going ahead: a confirmation still makes sense. */
const CONFIRMABLE = new Set<OrderStatus>(["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);

/** The website's order page (apps/web `routes.accountOrder`). */
export const orderPageUrl = (origin: string, number: string) =>
  `${origin}/account/orders/${encodeURIComponent(number)}`;

/**
 * ★ The customer's order emails (CHECKLIST 15), composed in the worker when the job runs:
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
  ) {}

  onModuleInit(): void {
    this.emails.register(EMAIL_JOBS.orderConfirmation, (id) => this.confirmation(id));
  }

  /**
   * To the address given at checkout. Skipped when the order was refunded (or never paid)
   * before the job ran: a "thank you" for a refunded order would only confuse.
   */
  async confirmation(orderId: string): Promise<MailMessage | null> {
    const owner = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { userId: true, status: true },
    });
    if (!owner || !CONFIRMABLE.has(owner.status)) return null;
    const order = await this.orders.getById(orderId);
    const shopUrl = this.config.env.WEB_ORIGIN[0]!;
    const email = await renderOrderConfirmation({
      order,
      // Guests have no account page to open; the email itself is their record.
      orderUrl: owner.userId ? orderPageUrl(shopUrl, order.number) : null,
      shopUrl,
    });
    return { to: order.email, ...email, idempotencyKey: `order-confirmation/${orderId}` };
  }
}
