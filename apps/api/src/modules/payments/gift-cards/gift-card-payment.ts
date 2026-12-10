import { BadRequestException, type Logger, UnauthorizedException } from "@nestjs/common";
import {
  type giftCardPurchaseInputSchema,
  type GiftCardPurchaseResponse,
  simulateDemoPayment,
} from "@shelfwise/shared";
import type { z } from "zod";

import type { RequestUser } from "../../../common/request-user.js";
import type { SavedMethodsService } from "../saved-methods.service.js";

type PurchaseInput = z.output<typeof giftCardPurchaseInputSchema>;

/**
 * Pays for a card with a saved method or the demo card form. No PaymentIntent: there's
 * nothing to reserve or capture later. Returns the payment's label, or the answer to give
 * when the payment didn't go through.
 */
export async function payForGiftCard(
  user: RequestUser | null,
  input: PurchaseInput,
  savedMethods: SavedMethodsService,
  log: Logger,
): Promise<{ label: string } | GiftCardPurchaseResponse> {
  const payment = input.payment;
  if (payment.method === "gift_card") {
    throw new BadRequestException("A gift card can't be paid with a gift card.");
  }
  if (payment.method === "saved") {
    if (!user) throw new UnauthorizedException("Sign in to pay with a saved method.");
    return { label: (await savedMethods.get(user.id, payment.savedMethodId)).label };
  }
  const outcome = simulateDemoPayment(payment, input.amountCents);
  if (outcome.status === "requires_action") {
    return { status: "requires_action", message: null, card: null };
  }
  if (outcome.status === "failed")
    return { status: "failed", message: outcome.message, card: null };
  if ("save" in payment && payment.save && user && outcome.savable) {
    await savedMethods.save(user.id, outcome.savable).catch((error: unknown) => {
      log.warn(`Payment method not saved: ${String(error)}`);
    });
  }
  return { label: outcome.label };
}
