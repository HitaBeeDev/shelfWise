import type { GiftCardDesign } from "@shelfwise/shared";

/*
 * One form state for all three steps, and one card that moves between places (FLIP),
 * never rebuilt.
 */

export type Stage = 1 | 2 | 3;

export type Details = {
  amountCents: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  purchaserEmail: string;
  message: string;
  deliverOn: string;
  design: GiftCardDesign;
};

export type Errors = Partial<Record<keyof Details, string>>;
