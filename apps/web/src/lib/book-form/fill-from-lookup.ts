import { type IsbnLookupResponse as Lookup } from "@shelfwise/shared";

import { BookFormValues, FillableField } from "./book-form.types";

/**
 * What an Open Library lookup adds to the form: only fields that are still empty, so
 * nothing the admin typed is overwritten. `kept` lists fields Open Library also had.
 */
export function fillFromLookup(
  values: Pick<BookFormValues, FillableField | "coverId" | "customCover">,
  lookup: Lookup,
): {
  patch: Partial<Pick<BookFormValues, FillableField | "coverId">>;
  filled: (FillableField | "coverId")[];
  kept: (FillableField | "coverId")[];
} {
  const found: Partial<Record<FillableField, string>> = {
    title: lookup.title,
    subtitle: lookup.subtitle ?? undefined,
    description: lookup.description,
    pages: lookup.pages === undefined ? undefined : String(lookup.pages),
    publishedYear: lookup.publishedYear === undefined ? undefined : String(lookup.publishedYear),
    publisher: lookup.publisher,
  };
  const patch: Partial<Pick<BookFormValues, FillableField | "coverId">> = {};
  const filled: (FillableField | "coverId")[] = [];
  const kept: (FillableField | "coverId")[] = [];

  for (const [field, value] of Object.entries(found) as [FillableField, string | undefined][]) {
    if (!value?.trim()) continue;
    if (String(values[field] ?? "").trim()) kept.push(field);
    else {
      patch[field] = value.trim();
      filled.push(field);
    }
  }
  if (lookup.coverId) {
    if (values.coverId === null) {
      patch.coverId = lookup.coverId;
      filled.push("coverId");
    } else if (values.coverId !== lookup.coverId) kept.push("coverId");
  }
  return { patch, filled, kept };
}
