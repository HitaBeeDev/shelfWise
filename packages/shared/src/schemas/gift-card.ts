import { z } from "zod";

import { centsSchema, emailSchema, idSchema, timestampSchema } from "./common";
import { demoPaymentInputSchema } from "./payment";

/*
 * ★ Gift cards / Gutscheine (CHECKLIST 25.8). Allowed under the Buchpreisbindung: a gift
 * card is a means of payment, not a discount, so a book bought with one still costs its
 * fixed price. A multi-purpose voucher (Mehrzweckgutschein, § 3 (15) UStG): no VAT when it
 * is sold, the books' 7% when it is spent. Valid for 3 years from the end of the year it
 * was bought (regular limitation period, § 195 BGB). Portfolio demo: bought through the
 * demo payment provider, nothing is charged.
 */

export const GIFT_CARD_AMOUNTS_CENTS = [1000, 2500, 5000, 10000] as const;
export const GIFT_CARD_MIN_CENTS = 500;
export const GIFT_CARD_MAX_CENTS = 25000;
export const GIFT_CARD_MESSAGE_MAX = 300;
/** Codes applied to one order at most. */
export const GIFT_CARDS_PER_ORDER = 3;
/** How far ahead a delivery can be scheduled. */
export const GIFT_CARD_SCHEDULE_DAYS = 365;

/**
 * The card's designs (the gift studio): one typographic card in four colourings, chosen
 * when it is bought, kept with it, and drawn the same in the shop and in the email.
 * `headline` is the English card's two lines (the email is in English); the shop
 * translates them. Contrast: each card's text is at least 4.5:1 on its colour.
 */
export const GIFT_CARD_DESIGNS = ["classic", "bold", "literary", "curious"] as const;
export const giftCardDesignSchema = z.enum(GIFT_CARD_DESIGNS);
export type GiftCardDesign = z.infer<typeof giftCardDesignSchema>;

export const GIFT_CARD_DESIGN_STYLE: Record<
  GiftCardDesign,
  { card: string; text: string; accent: string; headline: readonly [string, string] }
> = {
  // Ivory on midnight 13:1, a lime stop.
  classic: {
    card: "#202940",
    text: "#f3f0e7",
    accent: "#dce780",
    headline: ["One more", "chapter"],
  },
  // Rich black on vermilion 4.6:1 (ivory would be 3.6:1), an ivory stop.
  bold: { card: "#dc412c", text: "#171714", accent: "#f3f0e7", headline: ["Give a", "good story"] },
  // Rich black on paper 15:1, a vermilion stop.
  literary: {
    card: "#f1efe5",
    text: "#171714",
    accent: "#dc412c",
    headline: ["A world of", "stories"],
  },
  // Rich black on lime 13.5:1, a vermilion stop.
  curious: { card: "#dce780", text: "#171714", accent: "#dc412c", headline: ["Stay", "curious"] },
};

/** Unambiguous characters only: no 0/O, 1/I/L. */
export const GIFT_CARD_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/**
 * Codes look like `SWGC-7K4M-PQ2X-9HTA`. Typed codes are normalised (case, spaces,
 * dashes), so "swgc 7k4m pq2x 9hta" works too.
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

/** The last group, which the shop may show (receipts, "card ending 9HTA"). */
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
  /** The buyer's email, for the receipt. */
  purchaserEmail: emailSchema,
  message: z
    .string()
    .trim()
    .max(GIFT_CARD_MESSAGE_MAX, `Keep it under ${GIFT_CARD_MESSAGE_MAX} characters`)
    .optional(),
  /** When the email goes out (Berlin day, 09:00); today = right away. */
  deliverOn: dateSchema,
  /** The card's design; older clients send none and get the classic one. */
  design: giftCardDesignSchema.default("classic"),
  payment: demoPaymentInputSchema,
});
export type GiftCardPurchaseInput = z.input<typeof giftCardPurchaseInputSchema>;

export const giftCardStatusSchema = z.enum(["SCHEDULED", "ACTIVE", "USED_UP", "EXPIRED"]);
export type GiftCardStatus = z.infer<typeof giftCardStatusSchema>;

export const giftCardPurchaseResponseSchema = z.object({
  /** As with the order payment: `requires_action` = answer the 3-D Secure challenge. */
  status: z.enum(["succeeded", "requires_action", "failed"]),
  /** Why it failed ("Your card was declined."); null otherwise. */
  message: z.string().nullable(),
  /** The bought card; null unless succeeded. */
  card: z
    .object({
      giftCardId: idSchema,
      /**
       * Shown once to the buyer (demo: so the card can be tried right away). The database
       * keeps only its hash; the recipient's email carries it.
       */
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

/** A card in the account's wallet: its balance is the reader's store credit. */
export const walletGiftCardSchema = giftCardBalanceSchema.extend({
  id: idSchema,
  addedAt: timestampSchema,
});
export type WalletGiftCard = z.infer<typeof walletGiftCardSchema>;

export const giftCardWalletSchema = z.object({
  cards: z.array(walletGiftCardSchema),
  /** Spendable now: the active cards' balances. */
  storeCreditCents: centsSchema,
});
export type GiftCardWallet = z.infer<typeof giftCardWalletSchema>;

/**
 * End of the third year after the year of purchase (§ 195, § 199 BGB): bought any day
 * in 2026 → valid until 2029-12-31.
 */
export const giftCardExpiresOn = (boughtOn: string) => `${Number(boughtOn.slice(0, 4)) + 3}-12-31`;

/**
 * ★ How gift cards pay an order (pure, the API and the checkout summary): in the order
 * given, each card pays what it can of what's left, never more than its balance or the
 * total. Returns what each card pays and what is left for the payment method.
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

/* ── Checkout quote: the summary with codes applied, before the order exists ── */

export const appliedGiftCardSchema = z.object({
  last4: z.string(),
  amountCents: centsSchema,
  /** What is left on the card after this order. */
  remainingCents: centsSchema,
  source: z.enum(["code", "store_credit"]),
});
export type AppliedGiftCard = z.infer<typeof appliedGiftCardSchema>;
