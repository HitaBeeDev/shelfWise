import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
} from "@nestjs/common";
import {
  type CheckoutInput,
  type CheckoutResponse,
  orderTotals,
  pickupPointAddress,
  sameAddress,
} from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart.service.js";
import { CartService } from "../cart/cart.service.js";
import { AdminEvents } from "../events/admin-events.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { checkoutLines } from "./checkout-lines.js";
import { formatOrderNumber } from "./order-number.js";

const EMPTY_CART = "Your cart is empty.";

/**
 * ★ `POST /checkout` (CHECKLIST 14.1): cart → `Order(PENDING)` → Stripe PaymentIntent that
 * only authorises the card → `clientSecret` for the Payment Element.
 *
 * 1. In one transaction, with the cart row locked (no add or remove can slip in between
 *    reading and ordering): price every line from `Product.priceCents` now
 *    (`checkoutLines()`), check the stock, compute the totals with 7% VAT
 *    (`orderTotals()`), and create the order with frozen line snapshots and the cart it
 *    came from.
 * 2. After commit (no network call inside a transaction): create the PaymentIntent for the
 *    server's total, tagged with the order id, with one idempotency key per order.
 *
 * The request carries only the email, address and shipping method; nothing in it can
 * change a price or the total. The cart is left as it is: only the payment webhook takes
 * the bought books out (CartService.removePurchased).
 */
@Injectable()
export class CheckoutService {
  private readonly log = new Logger("Checkout");

  constructor(
    private readonly prisma: PrismaService,
    private readonly carts: CartService,
    private readonly payments: PaymentGateway,
    private readonly events: AdminEvents,
  ) {}

  async create(owner: CartOwner, input: CheckoutInput): Promise<CheckoutResponse> {
    const cartId = await this.carts.findCartId(owner);
    if (!cartId) throw new BadRequestException(EMPTY_CART);

    const order = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cartId}::uuid FOR UPDATE`;
      // Saved-for-later lines (CHECKLIST 25.7) aren't part of the order.
      const lines = await tx.cartItem.findMany({
        where: { cartId, savedAt: null },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          quantity: true,
          isGift: true,
          giftMessage: true,
          product: {
            select: {
              id: true,
              title: true,
              authorNames: true,
              format: true,
              isbn: true,
              priceCents: true,
              stock: true,
              isActive: true,
            },
          },
        },
      });
      const priced = checkoutLines(lines);
      if (!priced.ok) {
        if (priced.problem === "EMPTY") throw new BadRequestException(EMPTY_CART);
        throw new ConflictException(
          priced.problem === "SOLD_OUT"
            ? `Sold out: ${priced.titles.join(", ")}. Remove them from your cart to check out.`
            : `Not enough stock for: ${priced.titles.join(", ")}. Update your cart and try again.`,
        );
      }
      const totals = orderTotals(priced.subtotalCents, input.shippingMethod);
      const createdAt = new Date();
      const [{ counter }] = await tx.$queryRaw<[{ counter: bigint }]>`
        SELECT nextval('order_number_seq') AS counter`;
      return tx.order
        .create({
          data: {
            number: formatOrderNumber(Number(counter), createdAt),
            userId: owner.kind === "user" ? owner.userId : null,
            email: input.email,
            status: "PENDING",
            ...totals,
            // A pickup point's address is built from the point (CHECKLIST 25.7), so the
            // "Packstation 123 / Postnummer" lines can't disagree with it.
            shippingAddress: input.deliveryPoint
              ? pickupPointAddress(input.deliveryPoint, input.shippingAddress)
              : input.shippingAddress,
            deliveryPoint: input.deliveryPoint ?? Prisma.DbNull,
            // A note is for a driver at a door: not for lockers.
            deliveryNote: (!input.deliveryPoint && input.deliveryNote) || null,
            // Same as shipping (or none given): stored as null, "bill to the shipping address".
            billingAddress:
              input.billingAddress && !sameAddress(input.billingAddress, input.shippingAddress)
                ? input.billingAddress
                : Prisma.DbNull,
            shippingMethod: input.shippingMethod,
            cartId,
            createdAt,
            items: { create: priced.items },
            // The timeline starts here; every later step comes from transitionOrder().
            statusEvents: { create: { status: "PENDING", at: createdAt } },
          },
          select: { id: true, number: true, email: true },
        })
        .then((row) => ({
          ...row,
          totals,
          createdAt,
          itemCount: priced.items.reduce((sum, item) => sum + item.quantity, 0),
        }));
    });

    let authorization;
    try {
      authorization = await this.payments.authorize({
        orderId: order.id,
        amountCents: order.totals.totalCents,
        email: order.email,
      });
    } catch (error) {
      // No payment can ever reach this order: remove it rather than leave it pending.
      await this.prisma.order.delete({ where: { id: order.id }, select: { id: true } });
      if (error instanceof HttpException) throw error;
      this.log.error(
        `PaymentIntent for ${order.number} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException("The payment couldn't be started. Please try again.");
    }
    await this.prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: authorization.paymentIntentId },
      select: { id: true },
    });
    // ★ After the commit, and only once the order can be paid: an order whose payment
    // couldn't start was deleted above and never shows up in the admin feed.
    await this.events
      .publish({
        name: "order.created",
        payload: {
          orderId: order.id,
          number: order.number,
          totalCents: order.totals.totalCents,
          itemCount: order.itemCount,
          at: order.createdAt.toISOString(),
        },
      })
      .catch((error: unknown) => {
        this.log.error(`order.created for ${order.number} not published: ${String(error)}`);
      });
    return {
      orderId: order.id,
      orderNumber: order.number,
      totals: order.totals,
      clientSecret: authorization.clientSecret,
    };
  }
}
