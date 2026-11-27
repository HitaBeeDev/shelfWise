"use client";

import { type ReactNode, useId } from "react";
import { useFormContext, type UseFormRegisterReturn, useFormState } from "react-hook-form";

import { useLocalizeMessage } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Everything a control needs: RHF's `register()` result plus the accessibility wiring. */
export type FieldControlProps = UseFormRegisterReturn & {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
  "aria-required": boolean | undefined;
};

interface FormFieldProps {
  /** Dot path into the form values: `"email"`, `"shippingAddress.postalCode"`. */
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  /**
   * Fields whose rule also reads this one, re-checked when it changes (RHF `deps`): a
   * cross-field error shown on another field clears as soon as this one fixes it.
   */
  deps?: string[];
  /** `{(field) => <Input type="email" {...field} />}` */
  children: (field: FieldControlProps) => ReactNode;
}

/**
 * Label + control + hint + error for one field. The error is linked with
 * `aria-describedby` and the control gets `aria-invalid`, so screen readers announce
 * both; the Input/Select/Textarea components style themselves from `aria-invalid`.
 */
export function FormField({
  name,
  label,
  hint,
  required,
  className,
  deps,
  children,
}: FormFieldProps) {
  const { register } = useFormContext();
  const { errors } = useFormState({ name });
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const localize = useLocalizeMessage();
  const raw = errorAt(errors, name);
  const message = raw && localize(raw);
  const describedBy = [hint ? hintId : null, message ? errorId : null].filter(Boolean).join(" ");

  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-danger">
            *
          </span>
        )}
      </label>
      {children({
        ...register(name, deps ? { deps } : undefined),
        id,
        "aria-invalid": Boolean(message),
        "aria-describedby": describedBy || undefined,
        "aria-required": required || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {message && (
        <p id={errorId} className="flex items-start gap-1.5 text-xs font-medium text-danger">
          <svg aria-hidden viewBox="0 0 16 16" className="mt-px size-3.5 shrink-0">
            <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.5v4M8 10.5v1" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          {message}
        </p>
      )}
    </div>
  );
}

/** Reads `errors.a.b.message` for the path `"a.b"`. */
function errorAt(errors: Record<string, unknown>, path: string): string | undefined {
  let node: unknown = errors;
  for (const key of path.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  const message = (node as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}
