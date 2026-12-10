import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { addressSchema, orderNumberSchema, type OrderPaymentResponse } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart-row.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { OrderStatusService } from "./order-status.service.js";

const NOT_FOUND = "No order with that number.";
const PAID = new Set(["AUTHORIZED", "PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * Retrying a PENDING order's payment reuses its PaymentIntent, so an order can only be paid
 * once. Anyone but the owner gets the same 404 as an unknown number.
 */
@Injectable()
export class OrderPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly statuses: OrderStatusService,
  ) {}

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
}
