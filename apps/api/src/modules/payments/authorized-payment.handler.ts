import { Injectable, Logger } from "@nestjs/common";
import { cacheTags } from "@shelfwise/shared";
import type Stripe from "stripe";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PaymentsQueue } from "../../queues/payments.queue.js";
import { CartService } from "../cart/cart.service.js";
import { authorizationMismatch } from "./authorization.js";
import type { AfterCommit } from "./payment-events.service.js";
import { planReservation } from "./reservation.js";

type Tx = Prisma.TransactionClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Not enough stock when the card was authorised. Handled by the next checklist item
 * (order CANCELLED, authorisation released, emails). Until then it is thrown: the event
 * rolls back and Stripe retries it, so nothing is lost when that item lands.
 */
export class OutOfStockAtAuthorization extends Error {
  constructor(
    readonly orderId: string,
    readonly shortProductIds: string[],
  ) {
    super(`Order ${orderId}: not enough stock at authorisation (${shortProductIds.join(", ")})`);
  }
}

/**
 * ★ `payment_intent.amount_capturable_updated`: the card is authorised (CHECKLIST 14.2).
 * Runs inside the event's transaction (PaymentEventsService.processOnce):
 *
 * 1. The order from `metadata.orderId`, row locked; it must match the PaymentIntent
 *    exactly (`authorizationMismatch()`), and still be PENDING (a repeat is a no-op).
 * 2. Reserve the stock, all or nothing: lock the order's product rows in id order (two
 *    orders can't deadlock), check every line (`planReservation()`), then the conditional
 *    update `stock = stock - q WHERE stock >= q` per book, each of which must hit its row.
 * 3. Order → AUTHORIZED; the bought books leave the cart (CartService.removePurchasedIn).
 * 4. After commit: queue the capture job, and refresh the cached pages of the books whose
 *    stock changed.
 */
@Injectable()
export class AuthorizedPaymentHandler {
  private readonly log = new Logger("PaymentAuthorized");

  constructor(
    private readonly carts: CartService,
    private readonly payments: PaymentsQueue,
    private readonly cache: CacheInvalidationService,
  ) {}

  async work(tx: Tx, event: Stripe.Event): Promise<AfterCommit | void> {
    const intent = event.data.object as Stripe.PaymentIntent;
    const orderId = intent.metadata?.orderId;
    if (!orderId || !UUID.test(orderId)) {
      this.log.error(`${event.id}: PaymentIntent ${intent.id} has no valid metadata.orderId`);
      return;
    }
    const [order] = await tx.$queryRaw<
      {
        status: string;
        totalCents: number;
        currency: string;
        stripePaymentIntentId: string | null;
      }[]
    >`
      SELECT status::text AS status, total_cents AS "totalCents", currency,
             stripe_payment_intent_id AS "stripePaymentIntentId"
      FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (!order) {
      this.log.error(`${event.id}: no order ${orderId} for PaymentIntent ${intent.id}`);
      return;
    }
    const mismatch = authorizationMismatch(order, {
      id: intent.id,
      status: intent.status,
      currency: intent.currency,
      amountCapturable: intent.amount_capturable,
    });
    if (mismatch) {
      this.log.error(`${event.id}: order ${orderId} not reserved: ${mismatch}`);
      return;
    }
    if (order.status !== "PENDING") {
      // Already authorised (a second event for the same payment) or a dead order: the
      // expiry and cancel items deal with late authorisations of EXPIRED / CANCELLED ones.
      this.log.warn(`${event.id}: order ${orderId} is ${order.status}, nothing reserved`);
      return;
    }

    const lines = await tx.orderItem.findMany({
      where: { orderId },
      select: { productId: true, quantity: true },
    });
    const ids = [...new Set(lines.flatMap((l) => (l.productId ? [l.productId] : [])))].sort();
    const products =
      ids.length === 0
        ? []
        : await tx.$queryRaw<{ id: string; slug: string; stock: number; isActive: boolean }[]>`
            SELECT id::text, slug, stock, is_active AS "isActive" FROM products
            WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
            ORDER BY id FOR UPDATE`;
    const plan = planReservation(lines, products);
    if (!plan.ok) throw new OutOfStockAtAuthorization(orderId, plan.short);

    for (const { productId, quantity } of plan.take) {
      const updated = await tx.$executeRaw`
        UPDATE products SET stock = stock - ${quantity}, updated_at = now()
        WHERE id = ${productId}::uuid AND stock >= ${quantity}`;
      // Can't happen with the rows locked above; if it ever does, roll everything back.
      if (updated !== 1) throw new OutOfStockAtAuthorization(orderId, [productId]);
    }
    const authorized = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: { status: "AUTHORIZED" },
    });
    if (authorized.count !== 1) throw new Error(`Order ${orderId} left PENDING meanwhile`);
    await this.carts.removePurchasedIn(tx, orderId);
    this.log.log(`${event.id}: order ${orderId} AUTHORIZED, ${plan.take.length} books reserved`);
    // Book pages show the stock, and the web app caches them for hours.
    const tags = [cacheTags.books, ...products.map((p) => cacheTags.book(p.slug))];
    return async () => {
      try {
        await this.payments.enqueueCapture(orderId);
      } finally {
        await this.cache.invalidate(tags); // never throws
      }
    };
  }
}
