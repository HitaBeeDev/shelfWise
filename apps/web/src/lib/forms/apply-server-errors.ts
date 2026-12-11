"use client";

import "@/lib/zod-messages";

import { validationErrorDetailsSchema } from "@shelfwise/shared";
import { type FieldPath, type FieldValues, type UseFormSetError } from "react-hook-form";

import { ApiError } from "@/lib/api-error";

/** Root error key for messages that don't belong to one field. */
export const SERVER_ERROR = "root.server" as const;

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
