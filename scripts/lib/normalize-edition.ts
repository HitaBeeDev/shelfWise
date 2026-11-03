// One cached Open Library edition → a BookSeed, or every reason it can't be one. Pure:
// scripts/normalize.ts reads the cache and passes everything in.

import { type BookSeed, type BookSeedAuthor, bookSeedSchema } from "@shelfwise/shared";

import type { GenreSlug } from "../catalog-plan.ts";
import { priceFor, stockFor, toFormat, toLanguage, toTags, toYear } from "./catalog-rules.ts";
import { pickCoverId } from "./covers.ts";
import {
  looksLikeSpam,
  type OpenLibraryText,
  resolveDescription,
  type ShelfwiseDescription,
} from "./descriptions.ts";

/** The Books API `details` fields we use. */
export interface EditionDetails {
  title?: string;
  subtitle?: string;
  authors?: { key?: string; name?: string }[];
  number_of_pages?: number;
  physical_format?: string;
  languages?: { key: string }[];
  publishers?: string[];
  publish_date?: string;
  subjects?: string[];
  description?: OpenLibraryText;
  covers?: number[];
  works?: { key: string }[];
}

/** The search hit (work + its matching edition) that brought this ISBN in. */
export interface SearchHit {
  genre: GenreSlug;
  work: {
    title?: string;
    author_name?: string[];
    author_key?: string[];
    first_publish_year?: number;
    subject?: string[];
  };
  edition: { publisher?: string[]; publish_year?: number[]; cover_i?: number };
}

export interface EditionInput {
  isbn: string;
  details: EditionDetails | null;
  work: { title?: string; description?: OpenLibraryText } | null;
  hit: SearchHit | null;
  shelfwise?: ShelfwiseDescription | undefined;
}

export type NormalizeResult =
  { book: BookSeed } | { rejected: { isbn: string; title: string; reasons: string[] } };

/** "/authors/OL23919A" → "OL23919A"; anything else → null. */
function olKey(key: string | undefined, kind: "A" | "W"): string | null {
  const id = key?.split("/").pop() ?? "";
  return new RegExp(`^OL\\d+${kind}$`).test(id) ? id : null;
}

/** Spam editions often have spam titles: "((ALL (FAQ’s Guide))) Does Expedia Work 24/7?". */
function looksLikeSpamTitle(title: string): boolean {
  return looksLikeSpam(title) || /[【】{}~#@]|\(\(|24\/7|phone number/i.test(title);
}

function authorsOf(details: EditionDetails, hit: SearchHit | null): BookSeedAuthor[] {
  const fromEdition = (details.authors ?? [])
    .filter((a) => a.name?.trim())
    .map((a) => ({
      name: a.name!.trim(),
      openLibraryKey: olKey(a.key, "A"),
      role: "AUTHOR" as const,
    }));
  if (fromEdition.length > 0) return fromEdition;
  // 1 in 3 editions has no authors on the edition record: use the work's.
  const names = hit?.work.author_name ?? [];
  return names
    .map((name, i) => ({
      name: name.trim(),
      openLibraryKey: olKey(hit?.work.author_key?.[i], "A"),
      role: "AUTHOR" as const,
    }))
    .filter((a) => a.name);
}

export function normalizeEdition({
  isbn,
  details,
  work,
  hit,
  shelfwise,
}: EditionInput): NormalizeResult {
  const title = details?.title?.trim() ?? "";
  const reject = (reasons: string[]): NormalizeResult => ({ rejected: { isbn, title, reasons } });
  if (!details) return reject(["not found in Open Library"]);

  const reasons: string[] = [];
  if (looksLikeSpamTitle(title)) return reject(["spam title"]);

  const format = toFormat(details.physical_format);
  if (!format) reasons.push(`no paperback/hardcover format (${details.physical_format ?? "none"})`);
  const language = toLanguage((details.languages ?? []).map((l) => l.key));
  if (!language) reasons.push("not an English or German edition");
  if (!details.number_of_pages) reasons.push("no page count");
  const publishedYear = toYear(details.publish_date) ?? hit?.edition.publish_year?.[0] ?? null;
  if (!publishedYear) reasons.push("no publication year");
  const publisher = (details.publishers?.[0] ?? hit?.edition.publisher?.[0] ?? "").trim();
  if (!publisher) reasons.push("no publisher");
  const authors = authorsOf(details, hit);
  if (authors.length === 0) reasons.push("no author");
  const tags = toTags([...(details.subjects ?? []), ...(hit?.work.subject ?? [])]);
  if (tags.length === 0) reasons.push("no usable subjects");
  if (!hit) reasons.push("no genre (not found by a catalog subject)");

  const description = resolveDescription({
    edition: details.description,
    work: work?.description,
    shelfwise,
  });
  if ("rejected" in description) reasons.push("no description");

  if (
    reasons.length > 0 ||
    !format ||
    !language ||
    !publishedYear ||
    !hit ||
    "rejected" in description
  ) {
    return reject(reasons);
  }

  const firstYear = hit.work.first_publish_year;
  const candidate = {
    isbn,
    work: {
      title: (work?.title ?? hit.work.title ?? title).trim(),
      openLibraryKey: olKey(details.works?.[0]?.key, "W"),
      firstPublishedYear: firstYear && firstYear >= 1450 && firstYear <= 2100 ? firstYear : null,
    },
    title,
    subtitle: details.subtitle?.trim() || null,
    authors,
    description: description.description,
    descriptionSource: description.descriptionSource,
    genre: hit.genre,
    tags,
    format,
    pages: details.number_of_pages,
    language,
    publishedYear,
    publisher,
    priceCents: priceFor(isbn, format),
    stock: stockFor(isbn),
    coverId: pickCoverId({ covers: details.covers, searchCoverId: hit.edition.cover_i }),
  };

  // The shared contract has the last word (lengths, ISBN check digit, page range…).
  const parsed = bookSeedSchema.safeParse(candidate);
  if (!parsed.success) {
    return reject(
      parsed.error.issues.map((issue) => `${issue.path.join(".") || "book"}: ${issue.message}`),
    );
  }
  return { book: parsed.data };
}
