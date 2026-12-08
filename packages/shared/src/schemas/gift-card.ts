import { z } from "zod";

import { centsSchema, emailSchema, idSchema, timestampSchema } from "./common";
import { demoPaymentInputSchema } from "./payment";

/*
 * Gift cards are a means of payment, not a discount, so they're allowed under fixed book
 * prices. As multi-purpose vouchers (§ 3 (15) UStG) they carry no VAT when sold; the
 * books' 7% applies when they're spent. Valid for 3 years from the end of the purchase
 * year (§ 195 BGB).
 */

export const GIFT_CARD_AMOUNTS_CENTS = [1000, 2500, 5000, 10000] as const;
export const GIFT_CARD_MIN_CENTS = 500;
export const GIFT_CARD_MAX_CENTS = 25000;
export const GIFT_CARD_MESSAGE_MAX = 300;
export const GIFT_CARDS_PER_ORDER = 3;
export const GIFT_CARD_SCHEDULE_DAYS = 365;

/**
 * Drawn the same in the shop and the email. `headline` is English because the email is;
 * the shop translates it. Every text colour is at least 4.5:1 on its card.
 */
export const GIFT_CARD_DESIGNS = ["classic", "bold", "literary", "curious"] as const;
export const giftCardDesignSchema = z.enum(GIFT_CARD_DESIGNS);
export type GiftCardDesign = z.infer<typeof giftCardDesignSchema>;

export const GIFT_CARD_DESIGN_STYLE: Record<
  GiftCardDesign,
  { card: string; text: string; accent: string; headline: readonly [string, string] }
> = {
  // 13:1
  classic: {
    card: "#202940",
    text: "#f3f0e7",
    accent: "#dce780",
    headline: ["One more", "chapter"],
  },
  // 4.6:1 (ivory text would only reach 3.6:1)
  bold: { card: "#dc412c", text: "#171714", accent: "#f3f0e7", headline: ["Give a", "good story"] },
  // 15:1
  literary: {
    card: "#f1efe5",
    text: "#171714",
    accent: "#dc412c",
    headline: ["A world of", "stories"],
  },
  // 13.5:1
  curious: { card: "#dce780", text: "#171714", accent: "#dc412c", headline: ["Stay", "curious"] },
};

/** Unambiguous characters only: no 0/O, 1/I/L. */
export const GIFT_CARD_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/**
 * `SWGC-7K4M-PQ2X-9HTA`; case, spaces and dashes in typed codes are ignored.
 */
export function normalizeGiftCardCode(code: string): string {
  const raw = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("SWGC") ? raw.slice(4) : raw;
  return `SWGC-${body.match(/.{1,4}/g)?.join("-") ?? ""}`;
}

export const giftCardCodeSchema = z
  .string()
  .trim()
  .max(40)
  .transform(normalizeGiftCardCode)
  .refine(
    (code) => new RegExp(`^SWGC(-[${GIFT_CARD_ALPHABET}]{4}){3}$`).test(code),
    "That doesn't look like a gift card code (SWGC-XXXX-XXXX-XXXX)",
  );

/** The only part the shop may show. */
export const giftCardLast4 = (code: string) => normalizeGiftCardCode(code).slice(-4);

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

export const giftCardPurchaseInputSchema = z.object({
  amountCents: z
    .number()
    .int()
    .min(GIFT_CARD_MIN_CENTS, "At least €5")
    .max(GIFT_CARD_MAX_CENTS, "At most €250"),
  recipientName: z.string().trim().min(1, "Who is it for?").max(100),
  recipientEmail: emailSchema,
  senderName: z.string().trim().min(1, "Your name, so they know who it's from").max(100),
  purchaserEmail: emailSchema,
  message: z
    .string()
    .trim()
    .max(GIFT_CARD_MESSAGE_MAX, `Keep it under ${GIFT_CARD_MESSAGE_MAX} characters`)
    .optional(),
  /** Sent at 09:00 Berlin time; today means right away. */
  deliverOn: dateSchema,
  /** Older clients send none. */
  design: giftCardDesignSchema.default("classic"),
  payment: demoPaymentInputSchema,
});
export type GiftCardPurchaseInput = z.input<typeof giftCardPurchaseInputSchema>;

export const giftCardStatusSchema = z.enum(["SCHEDULED", "ACTIVE", "USED_UP", "EXPIRED"]);
export type GiftCardStatus = z.infer<typeof giftCardStatusSchema>;

export const giftCardPurchaseResponseSchema = z.object({
  /** `requires_action` means a 3-D Secure challenge. */
  status: z.enum(["succeeded", "requires_action", "failed"]),
  message: z.string().nullable(),
  card: z
    .object({
      giftCardId: idSchema,
      /** Shown once so the demo card can be tried right away; the database keeps a hash. */
      code: z.string(),
      amountCents: centsSchema,
      deliverOn: z.string(),
      recipientEmail: z.string(),
      paymentLabel: z.string(),
      design: giftCardDesignSchema,
    })
    .nullable(),
});
export type GiftCardPurchaseResponse = z.infer<typeof giftCardPurchaseResponseSchema>;

export const giftCardBalanceInputSchema = z.object({ code: giftCardCodeSchema });

export const giftCardBalanceSchema = z.object({
  last4: z.string(),
  status: giftCardStatusSchema,
  initialCents: centsSchema,
  balanceCents: centsSchema,
  expiresOn: z.string(),
});
export type GiftCardBalance = z.infer<typeof giftCardBalanceSchema>;

/** Balances in the wallet are the reader's store credit. */
export const walletGiftCardSchema = giftCardBalanceSchema.extend({
  id: idSchema,
  addedAt: timestampSchema,
});
export type WalletGiftCard = z.infer<typeof walletGiftCardSchema>;

export const giftCardWalletSchema = z.object({
  cards: z.array(walletGiftCardSchema),
  storeCreditCents: centsSchema,
});
export type GiftCardWallet = z.infer<typeof giftCardWalletSchema>;

/**
 * § 195, § 199 BGB: bought any day in 2026, valid until 2029-12-31.
 */
export const giftCardExpiresOn = (boughtOn: string) => `${Number(boughtOn.slice(0, 4)) + 3}-12-31`;

/**
 * Cards pay in the order given, each covering what it can of what's left.
 */
export function applyGiftCards<T extends { balanceCents: number }>(
  cards: readonly T[],
  totalCents: number,
): { applied: { card: T; amountCents: number }[]; giftCardCents: number; amountDueCents: number } {
  let left = totalCents;
  const applied: { card: T; amountCents: number }[] = [];
  for (const card of cards) {
    if (left === 0) break;
    const amountCents = Math.min(card.balanceCents, left);
    if (amountCents <= 0) continue;
    applied.push({ card, amountCents });
    left -= amountCents;
  }
  return { applied, giftCardCents: totalCents - left, amountDueCents: left };
}

// Checkout quote: the summary with codes applied, before the order exists

export const appliedGiftCardSchema = z.object({
  last4: z.string(),
  amountCents: centsSchema,
  /** After this order. */
  remainingCents: centsSchema,
  source: z.enum(["code", "store_credit"]),
});
export type AppliedGiftCard = z.infer<typeof appliedGiftCardSchema>;
