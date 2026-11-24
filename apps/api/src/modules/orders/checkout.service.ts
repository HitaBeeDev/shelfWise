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

/** The codes part of checkout and quote (parsed: normalised codes). */
interface Codes {
  shippingMethod: ShippingMethod;
  promoCode?: string;
  giftCardCodes?: string[];
  useStoreCredit?: boolean;
}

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
      // ★ Promo code (shipping only) and gift cards (CHECKLIST 25.8), checked again here
      // with the cards locked: the quote the page showed may be stale.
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
        // What gift cards don't pay.
        amountCents: amountDue(order.totals),
        email: order.email,
      });
    } catch (error) {
      // No payment can ever reach this order: remove it rather than leave it pending, and
      // give its gift card money back first (the ledger keeps both rows).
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
      paymentProvider: this.payments.provider,
    };
  }

  /**
   * ★ `POST /checkout/quote` (CHECKLIST 25.8): the summary for a promo code, gift cards and
   * store credit, before an order exists, by the same `price()` checkout uses. Nothing is
   * reserved: the codes are checked again, locked, when the order is placed.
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
   * The totals with the codes applied (shared by quote and checkout). `lock`: inside the
   * order's transaction, with the gift cards row-locked for spending. `problem`: the first
   * code that didn't apply, which stops a checkout (never silently charge more than the
   * customer saw).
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
