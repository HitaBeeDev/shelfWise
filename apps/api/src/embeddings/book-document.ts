import { createHash } from "node:crypto";

/**
 * The text a book is embedded from (CHECKLIST 12.1): title + authors + subjects +
 * description. One pure function, used by the seed (all books, locally) and later by the
 * API (one edited book), so both always embed the same text.
 *
 * Kept short on purpose: the model was trained on texts of up to 128 tokens (transformers.js
 * would accept 512, but quality drops past what it was trained on), so the most telling
 * parts come first and the description is cut at a sentence.
 */
export interface BookDocumentInput {
  title: string;
  subtitle?: string | null;
  authorNames: string;
  tags: readonly string[];
  description: string;
}

/** Subjects included: the first ones are the most specific after cleaning. */
const MAX_TAGS = 8;
/** Characters of description kept, cut back to the last full sentence. */
const MAX_DESCRIPTION = 600;

function shortDescription(description: string): string {
  const text = description.replace(/\s+/g, " ").trim();
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return sentenceEnd > MAX_DESCRIPTION / 2 ? cut.slice(0, sentenceEnd + 1) : `${cut.trimEnd()}…`;
}

export function buildBookDocument(book: BookDocumentInput): string {
  const title = book.subtitle ? `${book.title}: ${book.subtitle}` : book.title;
  return [
    title,
    book.authorNames ? `by ${book.authorNames}` : "",
    book.tags.slice(0, MAX_TAGS).join(", "),
    shortDescription(book.description),
  ]
    .filter((part) => part.trim() !== "")
    .join("\n");
}

/** SHA-256 of the document: an unchanged hash (and model) means the vector is current. */
export function contentHash(document: string): string {
  return createHash("sha256").update(document).digest("hex");
}
