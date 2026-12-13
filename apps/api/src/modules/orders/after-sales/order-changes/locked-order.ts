import { BadRequestException, NotFoundException } from "@nestjs/common";
import {
  berlinDate,
  evaluatePromoCode,
  orderNumberSchema,
  type OrderStatus,
  orderTotals,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import type { Prisma } from "../../../../generated/prisma/client.js";

const NOT_FOUND = "No order with that number.";

export interface LockedOrder {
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
  isDemo: boolean;
}

/** A payment amount to change once the transaction commits. */
export interface NewAmount {
  pi: string;
  cents: number;
}

/** The reader's own order, row-locked; anyone else's is the same 404 as a wrong number. */
export async function lockOwnOrder(
  tx: Prisma.TransactionClient,
  user: RequestUser,
  number: string,
): Promise<LockedOrder> {
  if (!orderNumberSchema.safeParse(number).success) throw new NotFoundException(NOT_FOUND);
  const [order] = await tx.$queryRaw<LockedOrder[]>`
    SELECT id::text, status::text AS status, user_id::text AS "userId",
           subtotal_cents AS "subtotalCents", shipping_cents AS "shippingCents",
           gift_card_cents AS "giftCardCents", promo_code AS "promoCode",
           shipping_method::text AS "shippingMethod", created_at AS "createdAt",
           stripe_payment_intent_id AS "stripePaymentIntentId", is_demo AS "isDemo"
    FROM orders WHERE number = ${number} FOR UPDATE`;
  if (!order || order.userId !== user.id) throw new NotFoundException(NOT_FOUND);
  return order;
}

/** The promo code is re-checked as of the order date; one that no longer applies is dropped. */
export function retotal(order: LockedOrder, subtotalCents: number, method: ShippingMethod) {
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
