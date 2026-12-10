import { UnauthorizedException } from "@nestjs/common";
import {
  type DemoPaymentOutcome,
  expiryValid,
  type ParsedDemoPaymentInput,
  simulateDemoPayment,
} from "@shelfwise/shared";

import type { RequestUser } from "../../../common/request-user.js";
import type { SavedMethodsService } from "../saved-methods.service.js";

/**
 * What the demo bank answers: the card form's simulated outcome, or for a saved method a
 * decline when nothing is due or the card expired.
 */
export async function simulateDemoOutcome(
  savedMethods: SavedMethodsService,
  user: RequestUser | null,
  payment: ParsedDemoPaymentInput,
  dueCents: number,
): Promise<DemoPaymentOutcome> {
  if (payment.method !== "saved") return simulateDemoPayment(payment, dueCents);
  if (!user) throw new UnauthorizedException("Sign in to pay with a saved method.");
  const saved = await savedMethods.get(user.id, payment.savedMethodId);
  if (dueCents === 0) {
    return {
      status: "failed",
      method: saved.type,
      declineCode: "nothing_due",
      message: "Nothing is left to pay: your gift cards cover the order.",
    };
  }
  if (
    saved.expMonth !== null &&
    saved.expYear !== null &&
    !expiryValid(saved.expMonth, saved.expYear)
  ) {
    return {
      status: "failed",
      method: saved.type,
      declineCode: "expired_card",
      message: `${saved.label} has expired. Remove it in your account and add a new card.`,
    };
  }
  return { status: "succeeded", method: saved.type, label: saved.label, savable: null };
}
