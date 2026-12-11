"use client";

import "@/lib/zod-messages";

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
