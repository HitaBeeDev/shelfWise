import { type DemoPaymentInput } from "@shelfwise/shared";

import { FieldErrors } from "./demo-payment.types";
import { errorsOf } from "./errors-of";

export interface SepaFormValues {
  iban: string;
  holder: string;
  mandateAccepted: boolean;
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
