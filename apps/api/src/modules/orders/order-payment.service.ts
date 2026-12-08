import { timingSafeEqual } from "node:crypto";

import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  addressSchema,
  hasInvoice,
  invoiceNumberFor,
  orderNumberSchema,
  type OrderPaymentResponse,
} from "@shelfwise/shared";

import { Signer } from "../../common/signing.js";
import { AppConfig } from "../../config/config.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart.service.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { renderInvoice } from "./invoice/invoice.js";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersService } from "./orders.service.js";

const NOT_FOUND = "No order with that number.";
const PAID = new Set(["AUTHORIZED", "PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * Retrying a PENDING order's payment reuses its PaymentIntent, so an order can only be paid
 * once. Invoices are for the owner, an admin, or the signed link in the confirmation email
 * (guests have no account); anyone else gets the same 404 as an unknown number.
 */
@Injectable()
export class OrderPaymentService {
  private readonly invoiceLinks: Signer;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly statuses: OrderStatusService,
    private readonly orders: OrdersService,
    config: AppConfig,
  ) {
    this.invoiceLinks = new Signer(config.env.COOKIE_SECRET, "invoice-link");
  }

  async resume(owner: CartOwner, number: string): Promise<OrderPaymentResponse> {
    const order = orderNumberSchema.safeParse(number).success
      ? await this.prisma.order.findUnique({
          where: { number },
          select: {
            id: true,
            number: true,
            status: true,
            userId: true,
            cartId: true,
            stripePaymentIntentId: true,
            email: true,
            shippingAddress: true,
            billingAddress: true,
            subtotalCents: true,
            shippingCents: true,
            shippingDiscountCents: true,
            vatCents: true,
            totalCents: true,
            giftCardCents: true,
          },
        })
      : null;
    if (!order || !(await this.statuses.owns(owner, order))) throw new NotFoundException(NOT_FOUND);
    if (order.status !== "PENDING" || !order.stripePaymentIntentId) {
      throw new ConflictException(
        PAID.has(order.status)
          ? "This order is paid already."
          : "This order can't be paid any more. Your books are still in your cart.",
      );
    }
    const authorization = await this.gateway.resume(order.stripePaymentIntentId, order.id);
    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: {
        subtotalCents: order.subtotalCents,
        shippingCents: order.shippingCents,
        shippingDiscountCents: order.shippingDiscountCents,
        vatCents: order.vatCents,
        totalCents: order.totalCents,
        giftCardCents: order.giftCardCents,
      },
      clientSecret: authorization.clientSecret,
      paymentProvider: this.gateway.provider,
      email: order.email,
      billingAddress: addressSchema.parse(order.billingAddress ?? order.shippingAddress),
    };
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
