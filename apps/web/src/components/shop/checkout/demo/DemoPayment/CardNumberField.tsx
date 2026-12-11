"use client";

import { digitsOnly } from "@shelfwise/shared";

import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { formatCardInput } from "../demo-payment/format-card-input";
import { cardBrandLabel } from "./card-label";
import { Field } from "./Field";

interface CardNumberFieldProps {
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}

export function CardNumberField({ value, error, onChange }: CardNumberFieldProps) {
  const t = useT();
  return (
    <Field label={t("card.number")} error={error} className="sm:col-span-2">
      {(id, invalid) => (
        <div className="relative">
          <Input
            id={id}
            aria-invalid={invalid}
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="1234 1234 1234 1234"
            value={value}
            onChange={(e) => onChange(formatCardInput(e.target.value))}
            className="pr-28 font-mono"
          />
          {digitsOnly(value).length >= 2 && (
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-ink-muted">
              {cardBrandLabel(t, value)}
            </span>
          )}
        </div>
      )}
    </Field>
  );
}
