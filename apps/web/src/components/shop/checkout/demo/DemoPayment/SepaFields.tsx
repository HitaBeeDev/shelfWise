"use client";

import { DEMO_TEST_IBANS } from "@shelfwise/shared";

import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { FieldErrors } from "../demo-payment/demo-payment.types";
import { formatIbanInput } from "../demo-payment/format-iban-input";
import type { SepaFormValues } from "../demo-payment/sepa-payment";
import { Field } from "./Field";
import { TestCredentials } from "./TestCredentials";

interface SepaFieldsProps {
  sepa: SepaFormValues;
  errors: FieldErrors;
  onChange: (sepa: SepaFormValues) => void;
}

export function SepaFields({ sepa, errors, onChange }: SepaFieldsProps) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <div className="grid gap-3 pt-3">
      <Field label={t("sepa.iban")} error={errors.iban}>
        {(id, invalid) => (
          <Input
            id={id}
            aria-invalid={invalid}
            autoComplete="off"
            placeholder="DE00 0000 0000 0000 0000 00"
            value={sepa.iban}
            onChange={(e) => onChange({ ...sepa, iban: formatIbanInput(e.target.value) })}
            className="font-mono"
          />
        )}
      </Field>
      <Field label={t("sepa.holder")} error={errors.holder}>
        {(id, invalid) => (
          <Input
            id={id}
            aria-invalid={invalid}
            value={sepa.holder}
            onChange={(e) => onChange({ ...sepa, holder: e.target.value })}
          />
        )}
      </Field>
      <div className="grid gap-1">
        <Checkbox
          label={t("sepa.accept")}
          description={t("sepa.mandate")}
          checked={sepa.mandateAccepted}
          onChange={(e) => onChange({ ...sepa, mandateAccepted: e.target.checked })}
        />
        {errors.mandateAccepted && (
          <p className="text-xs text-danger">{localize(errors.mandateAccepted)}</p>
        )}
      </div>
      <TestCredentials
        rows={DEMO_TEST_IBANS.map((test) => ({
          key: test.iban,
          label: localize(test.label),
          value: test.iban,
          onUse: () =>
            onChange({
              ...sepa,
              iban: test.iban,
              holder: sepa.holder || t("methods.try.nameValue"),
            }),
        }))}
        extra={["name"]}
      />
    </div>
  );
}
