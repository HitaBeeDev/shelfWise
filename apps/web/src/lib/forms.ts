"use client";

import "@/lib/zod-messages";

import { zodResolver } from "@hookform/resolvers/zod";
import { validationErrorDetailsSchema } from "@shelfwise/shared";
import {
  type FieldPath,
  type FieldValues,
  useForm,
  type UseFormProps,
  type UseFormReturn,
  type UseFormSetError,
} from "react-hook-form";
import type { z } from "zod";

import { ApiError } from "@/lib/api-error";

/** Root error key for messages that don't belong to one field. */
export const SERVER_ERROR = "root.server" as const;

/**
 * `useForm` wired to a schema from `@shelfwise/shared`, so the browser runs the exact
 * validation the API runs. Validates on blur first, then on every change once a field
 * has been touched (errors don't appear while the user is still typing).
 */
export function useZodForm<TInput extends FieldValues, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
  options: Omit<UseFormProps<TInput, unknown, TOutput>, "resolver"> = {},
): UseFormReturn<TInput, unknown, TOutput> {
  return useForm<TInput, unknown, TOutput>({
    mode: "onTouched",
    ...options,
    resolver: zodResolver(schema),
  });
}

/**
 * Puts an API error back onto the form: field errors under their fields (focusing the
 * first), everything else as one form-level message. Returns true when at least one
 * field error was applied.
 */
export function applyServerErrors<TValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TValues>,
  knownFields: readonly string[],
): boolean {
  if (!(error instanceof ApiError)) {
    setError(SERVER_ERROR, {
      type: "server",
      message: "Something went wrong. Please try again.",
    });
    return false;
  }

  const details = validationErrorDetailsSchema.safeParse(error.details);
  let applied = 0;
  const unplaced: string[] = [];

  if (details.success) {
    for (const [path, messages] of Object.entries(details.data.fieldErrors)) {
      const message = messages[0];
      if (!message) continue;
      // Only fields this form renders: an error for a field the user can't see goes in
      // the form-level message instead of vanishing.
      if (knownFields.includes(path)) {
        setError(
          path as FieldPath<TValues>,
          { type: "server", message },
          {
            shouldFocus: applied === 0,
          },
        );
        applied++;
      } else {
        unplaced.push(message);
      }
    }
    unplaced.push(...(details.data.formErrors ?? []));
  }

  if (applied === 0 || unplaced.length > 0) {
    setError(SERVER_ERROR, {
      type: "server",
      message: unplaced[0] ?? error.message,
    });
  }
  return applied > 0;
}

/**
 * Every path in the form values (`["email", "address", "address.city"]`). Built from the
 * current values, so give every form `defaultValues`: a field missing from them can't
 * receive a server error, and that error is shown at form level instead.
 */
export function collectPaths(values: unknown, prefix = ""): string[] {
  if (values === null || typeof values !== "object" || Array.isArray(values)) return [];
  return Object.entries(values).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return [path, ...collectPaths(value, path)];
  });
}
