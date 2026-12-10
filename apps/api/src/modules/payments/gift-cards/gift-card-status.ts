import type { GiftCardStatus } from "@shelfwise/shared";

export interface CardRow {
  id: string;
  last4: string;
  initialCents: number;
  balanceCents: number;
  deliverOn: Date;
  expiresOn: Date;
  walletUserId: string | null;
  addedToWalletAt: Date | null;
}

export const day = (date: Date) => date.toISOString().slice(0, 10);

export function giftCardStatus(
  card: Pick<CardRow, "balanceCents" | "deliverOn" | "expiresOn">,
  today: string,
): GiftCardStatus {
  if (day(card.deliverOn) > today) return "SCHEDULED";
  if (day(card.expiresOn) < today) return "EXPIRED";
  if (card.balanceCents === 0) return "USED_UP";
  return "ACTIVE";
}

export const giftCardView = (card: CardRow, today: string) => ({
  last4: card.last4,
  status: giftCardStatus(card, today),
  initialCents: card.initialCents,
  balanceCents: card.balanceCents,
  expiresOn: day(card.expiresOn),
});

/** Why a card can't pay today, or null when it can. */
export function unusable(card: CardRow, today: string): string | null {
  switch (giftCardStatus(card, today)) {
    case "SCHEDULED":
      return `This gift card can be used from ${day(card.deliverOn)}.`;
    case "EXPIRED":
      return `This gift card expired on ${day(card.expiresOn)}.`;
    case "USED_UP":
      return "This gift card has no balance left.";
    case "ACTIVE":
      return null;
  }
}
