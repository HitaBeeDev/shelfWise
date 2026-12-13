import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { amountDue, type CheckoutInput, type CheckoutResponse } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import type { CartOwner } from "../../cart/cart-row.js";
import { CartStore } from "../../cart/cart-store.service.js";
import { AdminEvents } from "../../events/admin-events.js";
import { releaseGiftCards } from "../../payments/gift-cards/gift-card-ledger.js";
import { PaymentGateway } from "../../payments/payment-gateway.js";
import { EMPTY_CART, lockedCheckoutLines } from "./checkout-cart.js";
import { priceCheckout } from "./checkout-pricing.js";
import { createPendingOrder, orderCreatedEvent, type PendingOrder } from "./pending-order.js";

/**
 * Creates the PENDING order in one transaction with the cart row locked, so nothing can be
 * added or removed between reading and ordering. The PaymentIntent is created after
 * commit, since network calls don't belong in a transaction. Nothing in the request can
 * change a price, and the cart stays as it is until the payment webhook empties it.
 */
@Injectable()
export class CheckoutService {
  private readonly log = new Logger("Checkout");

  constructor(
    private readonly prisma: PrismaService,
    private readonly carts: CartStore,
    private readonly payments: PaymentGateway,
    private readonly events: AdminEvents,
  ) {}

  async create(owner: CartOwner, input: CheckoutInput): Promise<CheckoutResponse> {
    const cartId = await this.carts.findCartId(owner);
    if (!cartId) throw new BadRequestException(EMPTY_CART);

    const order = await this.prisma.$transaction(async (tx) => {
      const priced = await lockedCheckoutLines(tx, cartId);
      // Checked again with the cards locked: the quote the page showed may be stale.
      const price = await priceCheckout(tx, owner, priced.subtotalCents, input, true);
      if (price.problem) throw new ConflictException(price.problem);
      if (amountDue(price.totals) === 0 && this.payments.provider !== "demo") {
        throw new ConflictException(
          "Gift cards can cover a whole order only with the demo payment provider.",
        );
      }
      return createPendingOrder(tx, owner, cartId, input, priced, price);
    });

    const authorization = await this.authorize(order);
    await this.prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: authorization.paymentIntentId },
      select: { id: true },
    });
    // Only once the order can be paid, so a deleted order never shows in the admin feed.
    if (!order.isDemo) {
      await this.events.publish(orderCreatedEvent(order)).catch((error: unknown) => {
        this.log.error(`order.created for ${order.number} not published: ${String(error)}`);
      });
    }
    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: order.totals,
      clientSecret: authorization.clientSecret,
      paymentProvider: this.payments.provider,
    };
  }

  private async authorize(order: PendingOrder) {
    try {
      return await this.payments.authorize({
        orderId: order.id,
        amountCents: amountDue(order.totals),
        email: order.email,
      });
    } catch (error) {
      // No payment can ever reach this order: remove it rather than leave it pending,
      // returning its gift card money first.
      await this.prisma.$transaction(async (tx) => {
        await releaseGiftCards(tx, order.id);
        await tx.order.delete({ where: { id: order.id }, select: { id: true } });
      });
      if (error instanceof HttpException) throw error;
      this.log.error(
        `PaymentIntent for ${order.number} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException("The payment couldn't be started. Please try again.");
    }
  }
}
