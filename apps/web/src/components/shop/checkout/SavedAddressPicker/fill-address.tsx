"use client";

import { type Address } from "@shelfwise/shared";

export const FIELDS = ["fullName", "line1", "line2", "postalCode", "city", "country"] as const;

/** Validated, so old errors clear. */
export function fillAddress(
  setValue: (name: string, value: unknown, options?: object) => void,
  prefix: string,
  address: Partial<Address>,
) {
  for (const field of FIELDS) {
    setValue(`${prefix}.${field}`, address[field] ?? (field === "country" ? "DE" : ""), {
      shouldValidate: field !== "line2" && address[field] !== undefined,
      shouldDirty: true,
    });
  }
}
