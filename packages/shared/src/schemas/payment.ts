import { z } from "zod";

import { idSchema, timestampSchema } from "./common";

/*
 * Payment methods and the demo payment provider. The shapes follow Stripe's, and the demo
 * provider feeds the same `payment_intent.*` events into the same webhook handlers, so
 * switching to Stripe's Payment Element changes the UI, not the order pipeline.
 */

export const paymentProviderSchema = z.enum(["stripe", "demo"]);
export type PaymentProvider = z.infer<typeof paymentProviderSchema>;

/** Stripe's `payment_method_types` names, plus our own gift card. */
export const PAYMENT_METHODS = [
  "card",
  "paypal",
  "apple_pay",
  "google_pay",
  "sepa_debit",
  "klarna",
  "gift_card",
] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

/**
 * How a method is confirmed, which decides the UI. `internal` collects nothing: gift cards
 * pay the whole order.
 */
export type PaymentFlow = "card" | "wallet" | "redirect" | "mandate" | "internal";

export const PAYMENT_METHOD_INFO: Record<
  PaymentMethod,
  { label: string; flow: PaymentFlow; note: string }
> = {
  card: { label: "Card", flow: "card", note: "Visa, Mastercard, American Express" },
  paypal: { label: "PayPal", flow: "redirect", note: "Approve the payment in your PayPal account" },
  apple_pay: { label: "Apple Pay", flow: "wallet", note: "Pay with a card in your Apple Wallet" },
  google_pay: { label: "Google Pay", flow: "wallet", note: "Pay with a card in Google Wallet" },
  sepa_debit: {
    label: "SEPA Direct Debit",
    flow: "mandate",
    note: "Debited from your bank account (Lastschrift)",
  },
  klarna: { label: "Klarna", flow: "redirect", note: "Pay in 30 days or in 3 instalments" },
  gift_card: { label: "Gift card", flow: "internal", note: "Paid in full with gift cards" },
};

/** Gift cards are applied earlier in checkout. */
export const CHECKOUT_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m !== "gift_card");

// Card and IBAN checks (pure, shared by the form and the server)

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

export function luhnValid(number: string): boolean {
  const digits = digitsOnly(number);
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export type CardBrand = "visa" | "mastercard" | "amex" | "unknown";

/** By IIN prefix. */
export function cardBrand(number: string): CardBrand {
  const d = digitsOnly(number);
  if (/^4/.test(d)) return "visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return "mastercard";
  if (/^3[47]/.test(d)) return "amex";
  return "unknown";
}

export const CARD_BRAND_LABEL: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  unknown: "Card",
};

/** Groups of four; Amex 4-6-5. */
export function formatCardNumber(number: string): string {
  const d = digitsOnly(number).slice(0, 19);
  if (cardBrand(d) === "amex") {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ");
  }
  return d.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export const normalizeIban = (iban: string) => iban.replace(/\s+/g, "").toUpperCase();

export const formatIban = (iban: string) =>
  normalizeIban(iban)
    .replace(/(.{4})(?=.)/g, "$1 ")
    .trim();

/** ISO 13616 check digits; SEPA countries only. */
export function ibanValid(iban: string): boolean {
  const value = normalizeIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(value)) return false;
  const rearranged = value.slice(4) + value.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  // Piecewise mod 97: the number is far too long for a double.
  let remainder = 0;
  for (const char of numeric) remainder = (remainder * 10 + Number(char)) % 97;
  return remainder === 1;
}

/** Cards expire at the end of their month. */
export function expiryValid(month: number, year: number, now: Date = new Date()): boolean {
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  const fullYear = year < 100 ? 2000 + year : year;
  const thisMonth = now.getUTCFullYear() * 12 + now.getUTCMonth();
  return fullYear * 12 + (month - 1) >= thisMonth && fullYear <= now.getUTCFullYear() + 20;
}

// Test credentials of the demo provider (like Stripe's test cards)

export type DemoCardBehaviour = "succeeds" | "three_d_secure" | "insufficient_funds" | "declined";

/** Any other valid number succeeds. */
export const DEMO_TEST_CARDS: readonly {
  number: string;
  behaviour: DemoCardBehaviour;
  label: string;
}[] = [
  { number: "4242 4242 4242 4242", behaviour: "succeeds", label: "Payment succeeds" },
  {
    number: "4000 0025 0000 3155",
    behaviour: "three_d_secure",
    label: "Asks for 3-D Secure, then succeeds",
  },
  {
    number: "4000 0000 0000 9995",
    behaviour: "insufficient_funds",
    label: "Declined (insufficient funds)",
  },
  { number: "4000 0000 0000 0002", behaviour: "declined", label: "Declined (generic)" },
  { number: "5555 5555 5555 4444", behaviour: "succeeds", label: "Mastercard, succeeds" },
];

export const DEMO_TEST_IBANS: readonly { iban: string; succeeds: boolean; label: string }[] = [
  { iban: "DE89 3704 0044 0532 0130 00", succeeds: true, label: "Mandate accepted" },
  { iban: "DE62 3704 0044 0532 0130 01", succeeds: false, label: "Debit fails (no funds)" },
];

export function demoCardBehaviour(number: string): DemoCardBehaviour {
  const digits = digitsOnly(number);
  return (
    DEMO_TEST_CARDS.find((card) => digitsOnly(card.number) === digits)?.behaviour ?? "succeeds"
  );
}

// What the payment step sends

const cardDetailsSchema = z
  .object({
    number: z.string().trim().refine(luhnValid, "Your card number is incomplete or invalid"),
    expMonth: z.coerce.number().int().min(1, "Invalid month").max(12, "Invalid month"),
    expYear: z.coerce.number().int().min(0).max(2100),
    cvc: z
      .string()
      .trim()
      .regex(/^\d{3,4}$/, "Your card's security code is incomplete"),
    holder: z.string().trim().min(1, "Name on the card").max(100),
  })
  .refine((c) => expiryValid(c.expMonth, c.expYear), {
    path: ["expMonth"],
    message: "Your card has expired",
  });
export type CardDetails = z.input<typeof cardDetailsSchema>;

const approvalSchema = z.enum(["approve", "cancel"]);

/**
 * Card numbers and IBANs reach the demo server only to be checked and reduced to brand,
 * last 4 and a keyed hash for spotting duplicates. Nothing stores a full number.
 */
export const demoPaymentInputSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("card"),
    card: cardDetailsSchema,
    /** Signed-in only. */
    save: z.boolean().optional(),
    threeDSecure: z.enum(["complete", "fail"]).optional(),
  }),
  z.object({
    method: z.literal("saved"),
    savedMethodId: idSchema,
  }),
  z.object({ method: z.literal("paypal"), approval: approvalSchema }),
  z.object({
    method: z.literal("klarna"),
    approval: approvalSchema,
    plan: z.enum(["pay_later", "pay_in_3"]).default("pay_later"),
  }),
  z.object({ method: z.literal("apple_pay"), approval: approvalSchema }),
  z.object({ method: z.literal("google_pay"), approval: approvalSchema }),
  z.object({
    method: z.literal("sepa_debit"),
    iban: z.string().trim().refine(ibanValid, "This IBAN isn't valid (check digits)"),
    holder: z.string().trim().min(1, "Account holder").max(100),
    mandateAccepted: z.literal(true, { error: "Accept the SEPA Direct Debit mandate" }),
    save: z.boolean().optional(),
  }),
  z.object({ method: z.literal("gift_card") }),
]);
export type DemoPaymentInput = z.input<typeof demoPaymentInputSchema>;
export type ParsedDemoPaymentInput = z.output<typeof demoPaymentInputSchema>;

/** Mirrors what `stripe.confirmPayment()` sends. */
export const demoConfirmInputSchema = z.object({
  /** Proves this browser may pay the PaymentIntent. */
  clientSecret: z.string().min(1).max(200),
  payment: demoPaymentInputSchema,
});
export type DemoConfirmInput = z.input<typeof demoConfirmInputSchema>;

/**
 * `succeeded` means authorised; the order is then confirmed by the same event pipeline as
 * Stripe's webhooks. After `failed` the order stays PENDING and can be paid again.
 */
export const demoConfirmResponseSchema = z.object({
  status: z.enum(["succeeded", "requires_action", "failed"]),
  /** Shopper-facing reason for `failed`. */
  message: z.string().nullable(),
  paymentLabel: z.string().nullable(),
});
export type DemoConfirmResponse = z.infer<typeof demoConfirmResponseSchema>;

// The simulation itself (runs on the server)

export type DemoPaymentOutcome =
  | {
      status: "succeeded";
      method: PaymentMethod;
      label: string;
      /** Never the full number. */
      savable: SavableMethod | null;
    }
  | { status: "requires_action"; method: "card" }
  | { status: "failed"; method: PaymentMethod; declineCode: string; message: string };

export interface SavableMethod {
  type: "card" | "sepa_debit";
  brand: string | null;
  last4: string;
  expMonth: number | null;
  expYear: number | null;
  holder: string;
  /** Only for the server's keyed duplicate hash; never stored. */
  secretForFingerprint: string;
}

const KLARNA_PLAN = { pay_later: "Pay in 30 days", pay_in_3: "Pay in 3" } as const;

/**
 * Saved methods are resolved by the server before this. An `amountDueCents` of 0 is only
 * payable by gift card.
 */
export function simulateDemoPayment(
  input: Exclude<ParsedDemoPaymentInput, { method: "saved" }>,
  amountDueCents: number,
): DemoPaymentOutcome {
  if (input.method === "gift_card") {
    return amountDueCents === 0
      ? { status: "succeeded", method: "gift_card", label: "Gift card", savable: null }
      : {
          status: "failed",
          method: "gift_card",
          declineCode: "amount_due",
          message: "Your gift cards don't cover the whole order. Choose a payment method.",
        };
  }
  if (amountDueCents === 0) {
    return {
      status: "failed",
      method: input.method,
      declineCode: "nothing_due",
      message: "Nothing is left to pay: your gift cards cover the order.",
    };
  }
  switch (input.method) {
    case "card": {
      const digits = digitsOnly(input.card.number);
      const brand = cardBrand(digits);
      const label = `${CARD_BRAND_LABEL[brand]} •••• ${digits.slice(-4)}`;
      const behaviour = demoCardBehaviour(digits);
      if (behaviour === "insufficient_funds") {
        return fail("card", "insufficient_funds", "Your card has insufficient funds.");
      }
      if (behaviour === "declined") return fail("card", "card_declined", "Your card was declined.");
      if (behaviour === "three_d_secure") {
        if (!input.threeDSecure) return { status: "requires_action", method: "card" };
        if (input.threeDSecure === "fail") {
          return fail(
            "card",
            "authentication_failed",
            "We couldn't verify your card (3-D Secure). You haven't been charged.",
          );
        }
      }
      return {
        status: "succeeded",
        method: "card",
        label,
        savable: {
          type: "card",
          brand: CARD_BRAND_LABEL[brand],
          last4: digits.slice(-4),
          expMonth: input.card.expMonth,
          expYear: input.card.expYear < 100 ? 2000 + input.card.expYear : input.card.expYear,
          holder: input.card.holder,
          secretForFingerprint: digits,
        },
      };
    }
    case "sepa_debit": {
      const iban = normalizeIban(input.iban);
      const test = DEMO_TEST_IBANS.find((t) => normalizeIban(t.iban) === iban);
      if (test && !test.succeeds) {
        return fail("sepa_debit", "insufficient_funds", "Your bank refused the direct debit.");
      }
      return {
        status: "succeeded",
        method: "sepa_debit",
        label: `SEPA Direct Debit •••• ${iban.slice(-4)}`,
        savable: {
          type: "sepa_debit",
          brand: null,
          last4: iban.slice(-4),
          expMonth: null,
          expYear: null,
          holder: input.holder,
          secretForFingerprint: iban,
        },
      };
    }
    case "klarna":
      return input.approval === "approve"
        ? {
            status: "succeeded",
            method: "klarna",
            label: `Klarna · ${KLARNA_PLAN[input.plan]}`,
            savable: null,
          }
        : fail("klarna", "payment_cancelled", "You cancelled the payment at Klarna.");
    case "paypal":
    case "apple_pay":
    case "google_pay": {
      const name = PAYMENT_METHOD_INFO[input.method].label;
      return input.approval === "approve"
        ? { status: "succeeded", method: input.method, label: name, savable: null }
        : fail(input.method, "payment_cancelled", `You cancelled the payment in ${name}.`);
    }
  }
}

function fail(method: PaymentMethod, declineCode: string, message: string): DemoPaymentOutcome {
  return { status: "failed", method, declineCode, message };
}

// Saved payment methods

export const SAVED_PAYMENT_METHODS_MAX = 5;

export const savedPaymentMethodSchema = z.object({
  id: idSchema,
  type: z.enum(["card", "sepa_debit"]),
  /** Null for a bank account. */
  brand: z.string().nullable(),
  last4: z.string().regex(/^[0-9A-Z]{4}$/),
  expMonth: z.number().int().min(1).max(12).nullable(),
  expYear: z.number().int().nullable(),
  holder: z.string(),
  label: z.string(),
  createdAt: timestampSchema,
});
export type SavedPaymentMethod = z.infer<typeof savedPaymentMethodSchema>;

export const savedPaymentMethodsSchema = z.object({ methods: z.array(savedPaymentMethodSchema) });
export type SavedPaymentMethods = z.infer<typeof savedPaymentMethodsSchema>;

export const savedMethodLabel = (m: Pick<SavedPaymentMethod, "type" | "brand" | "last4">) =>
  m.type === "card" ? `${m.brand ?? "Card"} •••• ${m.last4}` : `SEPA Direct Debit •••• ${m.last4}`;

export const orderPaymentSchema = z.object({
  method: paymentMethodSchema,
  label: z.string(),
});
export type OrderPayment = z.infer<typeof orderPaymentSchema>;
