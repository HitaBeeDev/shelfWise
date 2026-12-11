import type { InputHTMLAttributes } from "react";

import { Field } from "./Field";
import { FIELD_CLASSES } from "./gift-studio.constants";

interface TextFieldProps {
  id: string;
  label: string;
  error: string | undefined;
  value: string;
  onChange: (value: string) => void;
  input: Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "spellCheck">;
}

export function TextField({ id, label, error, value, onChange, input }: TextFieldProps) {
  return (
    <Field id={id} label={label} error={error}>
      {(p) => (
        <input
          {...p}
          {...input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={FIELD_CLASSES}
        />
      )}
    </Field>
  );
}
