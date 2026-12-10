import { Injectable } from "@nestjs/common";
import {
  amountDue,
  berlinDate,
  type CheckoutQuote,
  type CheckoutQuoteInput,
} from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import type { CartOwner } from "../../cart/cart-row.js";
import { CartStore } from "../../cart/cart-store.service.js";
import { resolveGiftCards } from "../../payments/gift-cards/gift-card-lookup.js";
import { type CheckoutCodes, priceCheckout } from "./checkout-pricing.js";

/**
 * Uses the same pricing as checkout. Nothing is reserved; codes are checked again,
 * locked, when the order is placed.
 */
@Injectable()
export class CheckoutQuoteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly carts: CartStore,
  ) {}

  async quote(owner: CartOwner, input: CheckoutQuoteInput & CheckoutCodes): Promise<CheckoutQuote> {
    const cartId = await this.carts.findCartId(owner);
    const subtotal = cartId
      ? await this.prisma.cartItem
          .findMany({
            where: { cartId, savedAt: null },
            select: { quantity: true, product: { select: { priceCents: true } } },
          })
          .then((lines) => lines.reduce((n, l) => n + l.quantity * l.product.priceCents, 0))
      : 0;
    const result = await priceCheckout(this.prisma, owner, subtotal, input, false);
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
}
