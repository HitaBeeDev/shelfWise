import type { FieldErrors, Values } from "./ContactForm.types";

export function fieldAria(formId: string, key: keyof Values, errors: FieldErrors) {
  return {
    id: `${formId}-${key}`,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${formId}-${key}-error` : undefined,
  };
}
