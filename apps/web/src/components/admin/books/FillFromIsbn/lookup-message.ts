import { listFields } from "@/lib/book-form/list-fields";

type Fields = Parameters<typeof listFields>[0];

/** What the lookup filled in, which authors it added, and what it left as typed. */
export function lookupMessage(filled: Fields, kept: Fields, addedAuthors: string[]) {
  const parts = [
    filled.length ? `Filled ${listFields(filled)}` : null,
    addedAuthors.length ? `added ${addedAuthors.join(", ")}` : null,
  ].filter(Boolean);
  const message = parts.length
    ? `${parts.join(" and ")} from Open Library.`
    : "Open Library had nothing for the empty fields.";
  return kept.length ? `${message} Kept your ${listFields(kept)}.` : message;
}
