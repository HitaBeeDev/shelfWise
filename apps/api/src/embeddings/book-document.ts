import { createHash } from "node:crypto";

/**
 * Shared by the seed and the API so both embed the same text. Kept short because the model
 * reads at most 128 tokens: title, authors and subjects come first, then the description
 * cut at a sentence within 300 characters. 93% of the seed books fit whole (measured with
 * the model's tokenizer); for the rest only the description's tail is lost.
 */
export interface BookDocumentInput {
  title: string;
  subtitle?: string | null;
  authorNames: string;
  tags: readonly string[];
  description: string;
}

/** The first subjects are the most specific after cleaning. */
const MAX_TAGS = 8;
const MAX_DESCRIPTION = 300;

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

/** An unchanged hash and model mean the stored vector is current. */
export function contentHash(document: string): string {
  return createHash("sha256").update(document).digest("hex");
}
