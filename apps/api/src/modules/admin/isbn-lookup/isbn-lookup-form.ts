import {
  bookInputSchema,
  cleanIsbn,
  isbn10To13,
  type IsbnLookupResponse,
  isValidIsbn10,
  isValidIsbn13,
} from "@shelfwise/shared";

/** The Books API fields the lookup reads. */
export interface EditionDetails {
  title?: unknown;
  subtitle?: unknown;
  number_of_pages?: unknown;
  publish_date?: unknown;
  publishers?: unknown;
  covers?: unknown;
  authors?: { name?: unknown }[];
  description?: unknown;
  works?: { key?: unknown }[];
}

export function toIsbn13(raw: string): string | null {
  const isbn = cleanIsbn(raw);
  if (isValidIsbn13(isbn)) return isbn;
  if (isValidIsbn10(isbn)) return isbn10To13(isbn);
  return null;
}

const fields = bookInputSchema.shape;
const valid = <T>(
  schema: { safeParse: (v: unknown) => { success: boolean; data?: T } },
  v: unknown,
) => {
  const parsed = schema.safeParse(v);
  return parsed.success ? parsed.data : undefined;
};

export function toLookup(
  details: EditionDetails,
  description: string | undefined,
  authorNames: string[],
): IsbnLookupResponse {
  const date = typeof details.publish_date === "string" ? details.publish_date : "";
  const year = /\b(1[4-9]\d\d|20\d\d)\b/.exec(date)?.[1];
  const publisher: unknown = Array.isArray(details.publishers) ? details.publishers[0] : undefined;
  const cover: unknown = Array.isArray(details.covers)
    ? (details.covers as unknown[]).find((c) => typeof c === "number" && c > 0)
    : undefined;
  const result: IsbnLookupResponse = {
    title: valid(fields.title, details.title),
    subtitle: valid(fields.subtitle, details.subtitle),
    pages: valid(fields.pages, details.number_of_pages),
    publishedYear: valid(fields.publishedYear, year ? Number(year) : undefined),
    publisher: valid(fields.publisher, typeof publisher === "string" ? publisher : undefined),
    coverId: valid(fields.coverId, cover),
    authorNames,
    description: valid(fields.description, description),
  };
  return Object.fromEntries(
    Object.entries(result).filter(([, v]) => v !== undefined),
  ) as IsbnLookupResponse;
}

export function names(raw: unknown[] | undefined): string[] {
  const out: string[] = [];
  for (const name of raw ?? []) {
    if (typeof name !== "string") continue;
    const trimmed = name.trim();
    if (trimmed && !out.some((n) => n.toLowerCase() === trimmed.toLowerCase())) out.push(trimmed);
  }
  return out;
}
