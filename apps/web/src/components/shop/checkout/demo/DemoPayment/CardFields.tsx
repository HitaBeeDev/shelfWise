"use client";

import { DEMO_TEST_CARDS, digitsOnly } from "@shelfwise/shared";

import { Input } from "@/components/ui/Input";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { CardFormValues } from "../demo-payment/card-payment";
import { cvcLength } from "../demo-payment/cvc-length";
import type { FieldErrors } from "../demo-payment/demo-payment.types";
import { formatExpiryInput } from "../demo-payment/format-expiry-input";
import { CardNumberField } from "./CardNumberField";
import { Field } from "./Field";
import { TestCredentials } from "./TestCredentials";

interface CardFieldsProps {
  card: CardFormValues;
  errors: FieldErrors;
  onChange: (card: CardFormValues) => void;
}

export function CardFields({ card, errors, onChange }: CardFieldsProps) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <div className="grid gap-3 pt-3 sm:grid-cols-2">
      <CardNumberField
        value={card.number}
        error={errors.number}
        onChange={(number) => onChange({ ...card, number })}
      />
      <Field label={t("card.expiry")} error={errors.expiry}>
        {(id, invalid) => (
          <Input
            id={id}
            aria-invalid={invalid}
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder={t("card.expiryPlaceholder")}
            value={card.expiry}
            onChange={(e) => onChange({ ...card, expiry: formatExpiryInput(e.target.value) })}
          />
        )}
      </Field>
      <Field label={t("card.cvc")} error={errors.cvc}>
        {(id, invalid) => (
          <Input
            id={id}
            aria-invalid={invalid}
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder={"•".repeat(cvcLength(card.number))}
            maxLength={cvcLength(card.number)}
            value={card.cvc}
            onChange={(e) => onChange({ ...card, cvc: digitsOnly(e.target.value) })}
          />
        )}
      </Field>
      <Field label={t("card.holder")} error={errors.holder} className="sm:col-span-2">
        {(id, invalid) => (
          <Input
            id={id}
            aria-invalid={invalid}
            autoComplete="cc-name"
            value={card.holder}
            onChange={(e) => onChange({ ...card, holder: e.target.value })}
          />
        )}
      </Field>
      <TestCredentials
        className="sm:col-span-2"
        rows={DEMO_TEST_CARDS.map((c) => ({
          key: c.number,
          label: localize(c.label),
          value: c.number,
          onUse: () =>
            onChange({
              ...card,
              number: c.number,
              expiry: "12 / 34",
              cvc: "123",
              // A fictional name too, so one click gives a form ready to pay.
              holder: card.holder || t("methods.try.nameValue"),
            }),
        }))}
        extra={["name", "expiry", "cvc"]}
      />
    </div>
  );
}
