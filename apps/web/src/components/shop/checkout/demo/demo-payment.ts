import {
  cardBrand,
  type DemoPaymentInput,
  demoPaymentInputSchema,
  digitsOnly,
  formatCardNumber,
  formatIban,
} from "@shelfwise/shared";

/* Kept out of the components so they can be tested without a browser. */

/** "1230", "12/30", "12 / 2030" → "12 / 30" as the shopper types. */
export function formatExpiryInput(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 4);
  if (digits.length <= 2)
    return digits.length === 2 && !raw.includes("/") ? `${digits} / ` : digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

/** "12 / 30" → { month: 12, year: 2030 }; null when incomplete. */
export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[2]);
  return { month: Number(match[1]), year: year < 100 ? 2000 + year : year };
}

export const formatCardInput = (raw: string) => formatCardNumber(raw);
export const formatIbanInput = (raw: string) => formatIban(raw).slice(0, 42);
export const cvcLength = (cardNumber: string) => (cardBrand(cardNumber) === "amex" ? 4 : 3);

export interface CardFormValues {
  number: string;
  expiry: string;
  cvc: string;
  holder: string;
}

export interface SepaFormValues {
  iban: string;
  holder: string;
  mandateAccepted: boolean;
}

export type FieldErrors = Partial<Record<string, string>>;

function errorsOf(input: unknown, paths: Record<string, string>): FieldErrors | null {
  const parsed = demoPaymentInputSchema.safeParse(input);
  if (parsed.success) return null;
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = paths[issue.path.join(".")] ?? "form";
    errors[key] ??= issue.message;
  }
  return errors;
}

export function cardPayment(
  values: CardFormValues,
  save: boolean,
): { payment: DemoPaymentInput } | { errors: FieldErrors } {
  const expiry = parseExpiry(values.expiry);
  if (!expiry) return { errors: { expiry: "Enter the expiry date as MM / YY" } };
  const payment = {
    method: "card" as const,
    card: {
      number: values.number,
      expMonth: expiry.month,
      expYear: expiry.year,
      cvc: values.cvc,
      holder: values.holder,
    },
    ...(save ? { save: true } : {}),
  };
  const errors = errorsOf(payment, {
    "card.number": "number",
    "card.expMonth": "expiry",
    "card.expYear": "expiry",
    "card.cvc": "cvc",
    "card.holder": "holder",
  });
  return errors ? { errors } : { payment };
}

export function sepaPayment(
  values: SepaFormValues,
  save: boolean,
): { payment: DemoPaymentInput } | { errors: FieldErrors } {
  const payment = {
    method: "sepa_debit" as const,
    iban: values.iban,
    holder: values.holder,
    mandateAccepted: values.mandateAccepted,
    ...(save ? { save: true } : {}),
  };
  const errors = errorsOf(payment, {
    iban: "iban",
    holder: "holder",
    mandateAccepted: "mandateAccepted",
  });
  // Validated: the mandate was accepted (the schema's `true` literal).
  return errors ? { errors } : { payment: payment as DemoPaymentInput };
}

export const succeededUrl = (returnUrl: string) =>
  `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}redirect_status=succeeded`;

export const SEPA_MANDATE =
  "By accepting this mandate, you authorise Shelfwise (demo creditor ID DE98ZZZ09999999999) to " +
  "send instructions to your bank to debit your account, and your bank to debit your account " +
  "in accordance with those instructions. You are entitled to a refund from your bank under " +
  "the terms of your agreement with it; a refund must be claimed within 8 weeks of the date " +
  "your account was debited.";
