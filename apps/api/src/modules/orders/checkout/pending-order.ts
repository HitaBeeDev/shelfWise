import type { CheckoutInput, OrderTotals } from "@shelfwise/shared";
import { DEMO_ACCOUNTS, pickupPointAddress, sameAddress } from "@shelfwise/shared";

import { Prisma } from "../../../generated/prisma/client.js";
import type { CartOwner } from "../../cart/cart-row.js";
import { redeemGiftCards } from "../../payments/gift-cards/gift-card-ledger.js";
import { formatOrderNumber } from "../order-number.js";
import type { lockedCheckoutLines } from "./checkout-cart.js";
import type { CheckoutPrice } from "./checkout-pricing.js";

type PricedLines = Awaited<ReturnType<typeof lockedCheckoutLines>>;

export interface PendingOrder {
  id: string;
  number: string;
  email: string;
  isDemo: boolean;
  totals: OrderTotals;
  createdAt: Date;
  itemCount: number;
}

/**
 * The only place an order is created, always PENDING (order-status-writes.spec.ts), with
 * its gift card money taken in the same transaction.
 */
export async function createPendingOrder(
  tx: Prisma.TransactionClient,
  owner: CartOwner,
  cartId: string,
  input: CheckoutInput,
  priced: PricedLines,
  { totals, applied, promoCode }: CheckoutPrice,
): Promise<PendingOrder> {
  const createdAt = new Date();
  const isDemo = owner.kind === "user" && owner.demo === true;
  const [{ counter }] = await tx.$queryRaw<[{ counter: bigint }]>`
    SELECT nextval('order_number_seq') AS counter`;
  const row = await tx.order.create({
    data: {
      number: formatOrderNumber(Number(counter), createdAt),
      userId: owner.kind === "user" ? owner.userId : null,
      email: isDemo ? DEMO_ACCOUNTS.guest.email : input.email,
      isDemo,
      status: "PENDING",
      ...totals,
      promoCode,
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
    select: { id: true, number: true, email: true, isDemo: true },
  });
  await redeemGiftCards(tx, row.id, applied);
  return {
    ...row,
    totals,
    createdAt,
    itemCount: priced.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

/** The admin feed's "order.created", sent once the order can be paid. */
export const orderCreatedEvent = (order: PendingOrder) =>
  ({
    name: "order.created",
    payload: {
      orderId: order.id,
      number: order.number,
      totalCents: order.totals.totalCents,
      itemCount: order.itemCount,
      at: order.createdAt.toISOString(),
    },
  }) as const;
