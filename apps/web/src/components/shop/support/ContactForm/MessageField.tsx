"use client";

import { Underlined } from "@/components/auth/auth-fields/Underlined";
import { Textarea } from "@/components/ui/Textarea";
import { useT } from "@/i18n/client/use-t";

import { textareaClass } from "./contact-form.constants";
import type { FieldErrors } from "./ContactForm.types";
import { Field } from "./Field";
import { fieldAria } from "./field-aria";

interface MessageFieldProps {
  formId: string;
  value: string;
  errors: FieldErrors;
  onChange: (value: string) => void;
}

export function MessageField({ formId, value, errors, onChange }: MessageFieldProps) {
  const t = useT();
  return (
    <Field id={`${formId}-message`} label={t("contact.message")} error={errors.message}>
      <Underlined>
        <Textarea
          {...fieldAria(formId, "message", errors)}
          rows={3}
          maxLength={4000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={textareaClass}
        />
      </Underlined>
    </Field>
  );
}
