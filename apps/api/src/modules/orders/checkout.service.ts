import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
} from "@nestjs/common";
import {
  amountDue,
  applyGiftCards,
  berlinDate,
  type CheckoutInput,
  type CheckoutQuote,
  type CheckoutQuoteInput,
  type CheckoutResponse,
  evaluatePromoCode,
  type OrderTotals,
  orderTotals,
  pickupPointAddress,
  sameAddress,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { CartOwner } from "../cart/cart.service.js";
import { CartService } from "../cart/cart.service.js";
import { AdminEvents } from "../events/admin-events.js";
import {
  redeemGiftCards,
  releaseGiftCards,
  resolveGiftCards,
} from "../payments/gift-cards/gift-card-ledger.js";
import { PaymentGateway } from "../payments/payment-gateway.js";
import { checkoutLines } from "./checkout-lines.js";
import { formatOrderNumber } from "./order-number.js";

const EMPTY_CART = "Your cart is empty.";

type Db = Prisma.TransactionClient;

interface Codes {
  shippingMethod: ShippingMethod;
  promoCode?: string;
  giftCardCodes?: string[];
  useStoreCredit?: boolean;
}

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
    private readonly carts: CartService,
    private readonly payments: PaymentGateway,
    private readonly events: AdminEvents,
  ) {}

  async create(owner: CartOwner, input: CheckoutInput): Promise<CheckoutResponse> {
    const cartId = await this.carts.findCartId(owner);
    if (!cartId) throw new BadRequestException(EMPTY_CART);

    const order = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cartId}::uuid FOR UPDATE`;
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
      // Checked again with the cards locked: the quote the page showed may be stale.
      const withCodes = await this.price(tx, owner, priced.subtotalCents, input, true);
      if (withCodes.problem) throw new ConflictException(withCodes.problem);
      const { totals, applied } = withCodes;
      if (amountDue(totals) === 0 && this.payments.provider !== "demo") {
        throw new ConflictException(
          "Gift cards can cover a whole order only with the demo payment provider.",
        );
      }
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
            promoCode: withCodes.promoCode,
            // A pickup point's address is built from the point, so the
            // "Packstation 123" line can't disagree with it.
            shippingAddress: input.deliveryPoint
              ? pickupPointAddress(input.deliveryPoint, input.shippingAddress)
              : input.shippingAddress,
            deliveryPoint: input.deliveryPoint ?? Prisma.DbNull,
            // Notes are for a driver at a door, not for lockers.
            deliveryNote: (!input.deliveryPoint && input.deliveryNote) || null,
            // Null means "bill to the shipping address".
            billingAddress:
              input.billingAddress && !sameAddress(input.billingAddress, input.shippingAddress)
                ? input.billingAddress
                : Prisma.DbNull,
            shippingMethod: input.shippingMethod,
            cartId,
            createdAt,
            items: { create: priced.items },
            statusEvents: { create: { status: "PENDING", at: createdAt } },
          },
          select: { id: true, number: true, email: true },
        })
        .then(async (row) => {
          await redeemGiftCards(tx, row.id, applied);
          return row;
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
    await this.prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: authorization.paymentIntentId },
      select: { id: true },
    });
    // Only once the order can be paid, so a deleted order never shows in the admin feed.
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
      paymentProvider: this.payments.provider,
    };
  }

  /**
   * Uses the same `price()` as checkout. Nothing is reserved; codes are checked again,
   * locked, when the order is placed.
   */
  async quote(owner: CartOwner, input: CheckoutQuoteInput & Codes): Promise<CheckoutQuote> {
    const cartId = await this.carts.findCartId(owner);
    const subtotal = cartId
      ? await this.prisma.cartItem
          .findMany({
            where: { cartId, savedAt: null },
            select: { quantity: true, product: { select: { priceCents: true } } },
          })
          .then((lines) => lines.reduce((n, l) => n + l.quantity * l.product.priceCents, 0))
      : 0;
    const result = await this.price(this.prisma, owner, subtotal, input, false);
    const storeCredit =
      owner.kind === "user"
        ? await resolveGiftCards(this.prisma, {
            codes: [],
            walletUserId: owner.userId,
            today: berlinDate(new Date()),
            lock: false,
          }).then((r) => r.cards.reduce((n, c) => n + c.balanceCents, 0))
        : 0;
    return {
      totals: result.totals,
      amountDueCents: amountDue(result.totals),
      promo: result.promo,
      promoError: result.promoError,
      giftCards: result.applied.map(({ card, amountCents }) => ({
        last4: card.last4,
        amountCents,
        remainingCents: card.balanceCents - amountCents,
        source: card.source,
      })),
      giftCardErrors: result.giftCardErrors,
      storeCreditCents: storeCredit,
    };
  }

  /**
   * `problem` is the first code that didn't apply. It stops a checkout, so the customer is
   * never silently charged more than they saw.
   */
  private async price(
    db: Db | PrismaService,
    owner: CartOwner,
    subtotalCents: number,
    input: Codes,
    lock: boolean,
  ) {
    const today = berlinDate(new Date());
    const shippingCents = shippingCentsFor(subtotalCents, input.shippingMethod);
    const promoResult = input.promoCode
      ? evaluatePromoCode(input.promoCode, {
          subtotalCents,
          shippingCents,
          method: input.shippingMethod,
          today,
        })
      : null;
    const promo = promoResult?.ok
      ? {
          code: promoResult.code,
          description: promoResult.description,
          shippingDiscountCents: promoResult.shippingDiscountCents,
        }
      : null;
    const promoError =
      promoResult && !promoResult.ok
        ? { code: promoResult.code, message: promoResult.message }
        : null;
    const beforeCards: OrderTotals = orderTotals(subtotalCents, input.shippingMethod, {
      shippingDiscountCents: promo?.shippingDiscountCents ?? 0,
    });
    const { cards, errors } = await resolveGiftCards(db, {
      codes: input.giftCardCodes ?? [],
      walletUserId: input.useStoreCredit && owner.kind === "user" ? owner.userId : null,
      today,
      lock,
    });
    const { applied, giftCardCents } = applyGiftCards(cards, beforeCards.totalCents);
    const totals = orderTotals(subtotalCents, input.shippingMethod, {
      shippingDiscountCents: promo?.shippingDiscountCents ?? 0,
      giftCardCents,
    });
    const problem = promoError?.message ?? errors[0]?.message ?? null;
    return {
      totals,
      applied,
      promo,
      promoCode: promo?.code ?? null,
      promoError,
      giftCardErrors: errors,
      problem,
    };
  }
}
