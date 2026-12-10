import { timingSafeEqual } from "node:crypto";

import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { hasInvoice, invoiceNumberFor, orderNumberSchema } from "@shelfwise/shared";

import { Signer } from "../../../common/signing.js";
import { AppConfig } from "../../../config/config.module.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import type { CartOwner } from "../../cart/cart-row.js";
import { OrdersService } from "../orders.service.js";
import { renderInvoice } from "./invoice.js";

const NOT_FOUND = "No order with that number.";

/**
 * Invoices are for the owner, an admin, or the signed link in the confirmation email
 * (guests have no account); anyone else gets the same 404 as an unknown number.
 */
@Injectable()
export class InvoicesService {
  private readonly invoiceLinks: Signer;

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    config: AppConfig,
  ) {
    this.invoiceLinks = new Signer(config.env.COOKIE_SECRET, "invoice-link");
  }

  /** No expiry: the invoice is the customer's record. */
  invoiceToken(orderId: string): string {
    return this.invoiceLinks.sign(orderId).slice(0, 40);
  }

  async invoice(
    owner: CartOwner,
    isAdmin: boolean,
    number: string,
    token: string | undefined,
  ): Promise<{ filename: string; pdf: Buffer }> {
    const row = orderNumberSchema.safeParse(number).success
      ? await this.prisma.order.findUnique({
          where: { number },
          select: { id: true, userId: true, cartId: true, status: true },
        })
      : null;
    if (!row) throw new NotFoundException(NOT_FOUND);
    const allowed =
      isAdmin ||
      (token !== undefined && this.validToken(row.id, token)) ||
      (owner.kind === "user" && row.userId === owner.userId);
    if (!allowed) throw new NotFoundException(NOT_FOUND);
    if (!hasInvoice(row.status)) {
      throw new ConflictException("The invoice is ready once the payment has gone through.");
    }
    const order = await this.orders.getById(row.id);
    const paidAt = order.history.find((h) => h.status === "PAID")?.at ?? null;
    return {
      filename: `Rechnung-${invoiceNumberFor(order.number)}.pdf`,
      pdf: renderInvoice({ order, paidAt }),
    };
  }

  /** Constant-time. */
  private validToken(orderId: string, token: string): boolean {
    const expected = Buffer.from(this.invoiceToken(orderId));
    const given = Buffer.from(token);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }
}
