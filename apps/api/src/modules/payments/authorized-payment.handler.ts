import { Injectable, Logger } from "@nestjs/common";
import { cacheTags } from "@shelfwise/shared";
import type Stripe from "stripe";

import { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { InventoryQueue } from "../../queues/inventory.queue.js";
import { PaymentsQueue } from "../../queues/payments.queue.js";
import { PurchasedItems } from "../cart/purchased-items.service.js";
import { transitionOrder } from "../orders/transition-order.js";
import { lockOrderToAuthorize } from "./authorized-payment/authorized-order.js";
import { lockOrderedProducts } from "./authorized-payment/ordered-products.js";
import { SoldOutOrders } from "./authorized-payment/sold-out-order.service.js";
import type { AfterCommit } from "./payment-event-work.js";
import { planReservation } from "./reservation.js";

/**
 * `payment_intent.amount_capturable_updated`. Reserves stock all or nothing: product rows
 * are locked in id order so two orders can't deadlock, then each book gets a conditional
 * `stock = stock - q WHERE stock >= q` that must hit its row. If any line is short, nothing
 * is reserved, so nobody is charged and nothing needs refunding.
 */
@Injectable()
export class AuthorizedPaymentHandler {
  private readonly log = new Logger("PaymentAuthorized");

  constructor(
    private readonly purchased: PurchasedItems,
    private readonly payments: PaymentsQueue,
    private readonly cache: CacheInvalidationService,
    private readonly soldOut: SoldOutOrders,
    private readonly inventory: InventoryQueue,
  ) {}

  async work(tx: Prisma.TransactionClient, event: Stripe.Event): Promise<AfterCommit | void> {
    const found = await lockOrderToAuthorize(tx, event, this.log);
    if (!found) return;
    const { orderId, isDemo } = found;
    const { lines, products } = await lockOrderedProducts(tx, orderId);
    const plan = planReservation(lines, products);
    if (!plan.ok) return this.soldOut.cancel(tx, event.id, found, plan.short);

    // A demo visitor's order takes no copies away from anyone else.
    const reserved = isDemo ? [] : plan.take;
    for (const { productId, quantity } of reserved) {
      const updated = await tx.$executeRaw`
        UPDATE products SET stock = stock - ${quantity}, updated_at = now()
        WHERE id = ${productId}::uuid AND stock >= ${quantity}`;
      // Can't happen with the rows locked; if it ever does, roll everything back.
      if (updated !== 1)
        throw new Error(`Order ${orderId}: stock of ${productId} changed under its lock`);
    }
    await transitionOrder(tx, orderId, "PENDING", "AUTHORIZED", { authorizedAt: new Date() });
    await this.purchased.removeIn(tx, orderId);
    this.log.log(`${event.id}: order ${orderId} AUTHORIZED, ${reserved.length} books reserved`);
    const tags = [cacheTags.books, ...products.map((p) => cacheTags.book(p.slug))];
    return async () => {
      try {
        await this.payments.enqueueCapture(orderId);
      } finally {
        await this.cache.invalidate(tags);
        await this.inventory.enqueueStockCheck(reserved.map((t) => t.productId));
      }
    };
  }
}
