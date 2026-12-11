import { demoPaymentInputSchema } from "@shelfwise/shared";

import { FieldErrors } from "./demo-payment.types";

export function errorsOf(input: unknown, paths: Record<string, string>): FieldErrors | null {
  const parsed = demoPaymentInputSchema.safeParse(input);
  if (parsed.success) return null;
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = paths[issue.path.join(".")] ?? "form";
    errors[key] ??= issue.message;
  }
  return errors;
}
