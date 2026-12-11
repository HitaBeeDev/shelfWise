"use client";

import { Underlined } from "@/components/auth/auth-fields/Underlined";
import { authFieldClass } from "@/components/auth/auth-styles";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import type { FieldErrors, Values } from "./ContactForm.types";
import { Field } from "./Field";
import { fieldAria } from "./field-aria";

interface GuestFieldsProps {
  formId: string;
  values: Values;
  errors: FieldErrors;
  onChange: (key: "name" | "email", value: string) => void;
}

export function GuestFields({ formId, values, errors, onChange }: GuestFieldsProps) {
  const t = useT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${formId}-name`} label={t("contact.name")} error={errors.name}>
        <Underlined>
          <Input
            {...fieldAria(formId, "name", errors)}
            autoComplete="name"
            value={values.name}
            onChange={(e) => onChange("name", e.target.value)}
            className={authFieldClass}
          />
        </Underlined>
      </Field>
      <Field id={`${formId}-email`} label={t("contact.email")} error={errors.email}>
        <Underlined>
          <Input
            {...fieldAria(formId, "email", errors)}
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            value={values.email}
            onChange={(e) => onChange("email", e.target.value)}
            className={authFieldClass}
          />
        </Underlined>
      </Field>
    </div>
  );
}
