import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  amountDue,
  berlinDate,
  type BuyAgainResult,
  cacheTags,
  evaluatePromoCode,
  type Order,
  orderChangeWindow,
  type OrderDeliveryUpdate,
  orderNumberSchema,
  type OrderStatus,
  orderTotals,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import type { RequestUser } from "../../../common/request-user.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { CartService } from "../../cart/cart.service.js";
import { OrderTransactions } from "../../events/order-transactions.js";
import { PaymentGateway } from "../../payments/payment-gateway.js";
import { restockOrder } from "../../payments/restock.js";
import { OrdersService } from "../orders.service.js";
import { transitionOrder } from "../transition-order.js";

type Tx = Prisma.TransactionClient;

const NOT_FOUND = "No order with that number.";

interface LockedOrder {
  id: string;
  status: OrderStatus;
  userId: string | null;
  subtotalCents: number;
  shippingCents: number;
  giftCardCents: number;
  promoCode: string | null;
  shippingMethod: ShippingMethod;
  createdAt: Date;
  stripePaymentIntentId: string | null;
}

/**
 * ★ What a customer can still change about an order (CHECKLIST 25.9), by the shared
 * `orderChangeWindow()` rules, on the order's row lock:
 *
 * - **Cancel** the whole order while the money isn't captured (PENDING / AUTHORIZED): the
 *   authorisation is released, reserved copies go back, gift card money returns
 *   (transitionOrder). No refund is ever needed.
 * - **Cancel one line**: the line moves to `order_line_cancellations`, the totals are
 *   recomputed by the one money rule (`orderTotals`, the promo code re-checked), and the
 *   payment follows: a PENDING PaymentIntent gets the new amount; an AUTHORIZED one is
 *   later captured for less (the capture job reads the order). The last line cancels the
 *   order. Not with gift cards (their money is spread over the lines): cancel all instead.
 * - **Change the address** until the parcel is packed; the shipping method only before
 *   payment (it changes the total).
 * - **Buy again**: the order's books back in the cart, skipping what can't be sold.
 */
@Injectable()
export class OrderChangesService {
  private readonly log = new Logger("OrderChanges");

  constructor(
    private readonly transactions: OrderTransactions,
    private readonly orders: OrdersService,
    private readonly gateway: PaymentGateway,
    private readonly carts: CartService,
    private readonly cache: CacheInvalidationService,
  ) {}

  async cancel(user: RequestUser, number: string, itemId?: string): Promise<Order> {
    let release: string | null = null;
    let newAmount: { pi: string; cents: number } | null = null;
    let restocked: { id: string; slug: string }[] = [];
    const orderId = await this.transactions.run(async (tx) => {
      const order = await this.lock(tx, user, number);
      if (!orderChangeWindow(order.status).canCancel) {
        throw new ConflictException(
          orderChangeWindow(order.status).reason ?? "This order can't be cancelled.",
        );
      }
      const lines = await tx.orderItem.findMany({
        where: { orderId: order.id },
        select: { id: true, productId: true, title: true, quantity: true, unitPriceCents: true },
      });
      const line = itemId ? lines.find((l) => l.id === itemId) : undefined;
      if (itemId && !line) throw new NotFoundException("That line isn't on this order.");

      // The whole order (or its last line): it ends here.
      if (!line || lines.length === 1) {
        if (order.status === "AUTHORIZED") restocked = await restockOrder(tx, order.id);
        await transitionOrder(tx, order.id, order.status, "CANCELLED", {
          cancelReason: "CUSTOMER_REQUEST",
        });
        release = order.stripePaymentIntentId;
        return order.id;
      }

      if (order.giftCardCents > 0) {
        throw new ConflictException(
          "This order is partly paid with a gift card: cancel the whole order instead.",
        );
      }
      await tx.orderLineCancellation.create({
        data: {
          orderId: order.id,
          productId: line.productId,
          title: line.title,
          quantity: line.quantity,
          lineTotalCents: line.unitPriceCents * line.quantity,
        },
        select: { id: true },
      });
      await tx.orderItem.delete({ where: { id: line.id }, select: { id: true } });
      // Reserved copies of this line go back on the shelf.
      if (order.status === "AUTHORIZED" && line.productId) {
        const [row] = await tx.$queryRaw<{ slug: string }[]>`
          UPDATE products SET stock = stock + ${line.quantity}, updated_at = now()
          WHERE id = ${line.productId}::uuid RETURNING slug`;
        if (row) restocked = [{ id: line.productId, slug: row.slug }];
      }
      const subtotal = order.subtotalCents - line.unitPriceCents * line.quantity;
      const totals = this.retotal(order, subtotal, order.shippingMethod);
      await tx.order.update({
        where: { id: order.id },
        data: { ...totals.totals, promoCode: totals.promoCode },
        select: { id: true },
      });
      if (order.status === "PENDING" && order.stripePaymentIntentId) {
        newAmount = { pi: order.stripePaymentIntentId, cents: amountDue(totals.totals) };
      }
      this.log.log(`Order ${number}: line "${line.title}" cancelled by the customer`);
      return order.id;
    });

    // After the commit: calls to the payment provider never run inside a transaction.
    await this.afterCommit(orderId, release, newAmount, restocked);
    return this.orders.getById(orderId);
  }

  async updateDelivery(
    user: RequestUser,
    number: string,
    input: OrderDeliveryUpdate,
  ): Promise<Order> {
    let newAmount: { pi: string; cents: number } | null = null;
    const orderId = await this.transactions.run(async (tx) => {
      const order = await this.lock(tx, user, number);
      const changes = orderChangeWindow(order.status);
      if (!changes.canChangeAddress) {
        throw new ConflictException(changes.reason ?? "The address can't change any more.");
      }
      const method = input.shippingMethod ?? order.shippingMethod;
      if (method !== order.shippingMethod && !changes.canChangeMethod) {
        throw new ConflictException(changes.reason ?? "The shipping method can't change any more.");
      }
      const data: Prisma.OrderUpdateInput = {
        shippingAddress: input.shippingAddress,
        // A new home address drops a pickup point; the note goes with the address.
        deliveryPoint: Prisma.DbNull,
        deliveryNote: input.deliveryNote || null,
      };
      if (method !== order.shippingMethod) {
        if (order.giftCardCents > 0) {
          throw new ConflictException("Orders paid with a gift card keep their shipping method.");
        }
        const totals = this.retotal(order, order.subtotalCents, method);
        Object.assign(data, totals.totals, { shippingMethod: method, promoCode: totals.promoCode });
        if (order.stripePaymentIntentId) {
          newAmount = { pi: order.stripePaymentIntentId, cents: amountDue(totals.totals) };
        }
      }
      await tx.order.update({ where: { id: order.id }, data, select: { id: true } });
      return order.id;
    });
    await this.afterCommit(orderId, null, newAmount, []);
    return this.orders.getById(orderId);
  }

  async buyAgain(user: RequestUser, number: string): Promise<BuyAgainResult> {
    const order = await this.orders.get(user, number);
    const result: BuyAgainResult = { added: [], skipped: [] };
    for (const item of order.items) {
      if (!item.productId) {
        result.skipped.push({ title: item.title, reason: "This edition isn't sold any more." });
        continue;
      }
      try {
        await this.carts.addItem(
          { kind: "user", userId: user.id },
          { productId: item.productId, quantity: item.quantity },
        );
        result.added.push({ title: item.title, quantity: item.quantity });
      } catch (error) {
        if (!(error instanceof HttpException)) throw error;
        result.skipped.push({ title: item.title, reason: error.message });
      }
    }
    return result;
  }

  /** The owner's order, row-locked; anyone else's is the same 404 as a wrong number. */
  private async lock(tx: Tx, user: RequestUser, number: string): Promise<LockedOrder> {
    if (!orderNumberSchema.safeParse(number).success) throw new NotFoundException(NOT_FOUND);
    const [order] = await tx.$queryRaw<LockedOrder[]>`
      SELECT id::text, status::text AS status, user_id::text AS "userId",
             subtotal_cents AS "subtotalCents", shipping_cents AS "shippingCents",
             gift_card_cents AS "giftCardCents", promo_code AS "promoCode",
             shipping_method::text AS "shippingMethod", created_at AS "createdAt",
             stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE number = ${number} FOR UPDATE`;
    if (!order || order.userId !== user.id) throw new NotFoundException(NOT_FOUND);
    return order;
  }

  /**
   * New totals by the one money rule. The promo code is checked again for the new subtotal
   * and method, on the day the order was placed: a code that no longer applies is dropped.
   */
  private retotal(order: LockedOrder, subtotalCents: number, method: ShippingMethod) {
    if (subtotalCents <= 0) throw new BadRequestException("An order needs at least one book.");
    const promo = order.promoCode
      ? evaluatePromoCode(order.promoCode, {
          subtotalCents,
          shippingCents: shippingCentsFor(subtotalCents, method),
          method,
          today: berlinDate(order.createdAt),
        })
      : null;
    return {
      totals: orderTotals(subtotalCents, method, {
        shippingDiscountCents: promo?.ok ? promo.shippingDiscountCents : 0,
      }),
      promoCode: promo?.ok ? promo.code : null,
    };
  }

  private async afterCommit(
    orderId: string,
    release: string | null,
    newAmount: { pi: string; cents: number } | null,
    restocked: { id: string; slug: string }[],
  ): Promise<void> {
    const steps: Promise<unknown>[] = [];
    if (release) steps.push(this.gateway.cancelAuthorization(release, orderId));
    if (newAmount) steps.push(this.gateway.updateAmount(newAmount.pi, orderId, newAmount.cents));
    if (restocked.length > 0) {
      steps.push(
        this.cache.invalidate([cacheTags.books, ...restocked.map((b) => cacheTags.book(b.slug))]),
      );
    }
    for (const result of await Promise.allSettled(steps)) {
      if (result.status === "rejected") {
        this.log.error(`Order ${orderId}: after a customer change: ${String(result.reason)}`);
      }
    }
  }
}
