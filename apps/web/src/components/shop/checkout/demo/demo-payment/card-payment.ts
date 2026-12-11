import { type DemoPaymentInput } from "@shelfwise/shared";

import { FieldErrors } from "./demo-payment.types";
import { errorsOf } from "./errors-of";
import { parseExpiry } from "./parse-expiry";

export interface CardFormValues {
  number: string;
  expiry: string;
  cvc: string;
  holder: string;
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
