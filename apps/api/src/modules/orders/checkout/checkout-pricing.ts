import {
  applyGiftCards,
  berlinDate,
  evaluatePromoCode,
  type OrderTotals,
  orderTotals,
  shippingCentsFor,
  type ShippingMethod,
} from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import type { CartOwner } from "../../cart/cart-row.js";
import { resolveGiftCards } from "../../payments/gift-cards/gift-card-lookup.js";

export interface CheckoutCodes {
  shippingMethod: ShippingMethod;
  promoCode?: string;
  giftCardCodes?: string[];
  useStoreCredit?: boolean;
}

export type CheckoutPrice = Awaited<ReturnType<typeof priceCheckout>>;

/**
 * Totals with the promo code and gift cards applied, the same for the quote and the
 * order. `problem` is the first code that didn't apply. It stops a checkout, so the
 * customer is never silently charged more than they saw.
 */
export async function priceCheckout(
  db: Prisma.TransactionClient | PrismaService,
  owner: CartOwner,
  subtotalCents: number,
  input: CheckoutCodes,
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
