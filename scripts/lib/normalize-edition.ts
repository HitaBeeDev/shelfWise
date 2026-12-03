// One cached Open Library edition → a BookSeed, or every reason it can't be one. Pure:
// scripts/normalize.ts reads the cache and passes everything in.

import { type BookSeed, type BookSeedAuthor, bookSeedSchema } from "@shelfwise/shared";

import type { GenreSlug } from "../catalog-plan.ts";
import {
  notTheBookReason,
  priceFor,
  stockFor,
  toFormat,
  toLanguage,
  toPages,
  toTags,
  toYear,
} from "./catalog-rules.ts";
import { pickCoverId } from "./covers.ts";
import { assignGenre } from "./genres.ts";
import { nameKey } from "./group.ts";
import { cleanIsbn, isbn10To13, isValidIsbn10, isValidIsbn13 } from "./isbn.ts";
import {
  looksLikeSpam,
  type OpenLibraryText,
  resolveDescription,
  type ShelfwiseDescription,
} from "./descriptions.ts";
import {
  dimensionsOf,
  editionFeaturesOf,
  readingAgeMinOf,
  titleWithoutAge,
  weightGramsOf,
} from "./edition-details.ts";
import { tableOfContentsOf } from "./table-of-contents.ts";

/** The Books API `details` fields we use. */
export interface EditionDetails {
  /** The edition record, "/books/OL39641255M". */
  key?: string;
  isbn_13?: string[];
  isbn_10?: string[];
  title?: string;
  subtitle?: string;
  authors?: { key?: string; name?: string }[];
  number_of_pages?: number;
  /** Free text, e.g. "xvii, 312 p."; used when number_of_pages is missing. */
  pagination?: string;
  physical_format?: string;
  languages?: { key: string }[];
  publishers?: string[];
  publish_date?: string;
  subjects?: string[];
  description?: OpenLibraryText;
  covers?: number[];
  works?: { key: string }[];
  /** "Movie Tie-In Edition (3)", "Large print edition", "1. Auflage ; ab 8 Jahren". */
  edition_name?: string;
  full_title?: string;
  /** "6.7 x 4.2 x 0.9 inches". */
  physical_dimensions?: string;
  /** "1.4 pounds". */
  weight?: string;
  /** Open Library's toc items: `{ level, label, title, pagenum }`. */
  table_of_contents?: unknown;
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
  edition: { publisher?: string[]; publish_year?: number[]; cover_i?: number; language?: string[] };
}

export interface EditionInput {
  isbn: string;
  details: EditionDetails | null;
  work: { title?: string; description?: OpenLibraryText } | null;
  hit: SearchHit | null;
  shelfwise?: ShelfwiseDescription | undefined;
  /** The Books API's preview fields, beside `details` in the same answer. */
  preview?: { preview?: string; preview_url?: string } | null;
}

/**
 * Open Library's preview → where a shopper can read the edition (pure). Only `full`
 * (public domain) and `borrow` (a free Internet Archive loan); `restricted` copies are
 * for print-disabled readers and `noview` has nothing. Only Internet Archive links, as
 * https (Open Library sometimes still writes http).
 */
export function readOnlineOf(
  preview: EditionInput["preview"],
): { access: "full" | "borrow"; url: string } | null {
  const access = preview?.preview;
  if (access !== "full" && access !== "borrow") return null;
  try {
    const url = new URL(preview?.preview_url ?? "");
    if (url.hostname !== "archive.org" || !/^\/details\/[\w.-]+$/.test(url.pathname)) return null;
    url.protocol = "https:";
    url.search = "";
    url.hash = "";
    return { access, url: url.toString() };
  } catch {
    return null;
  }
}

export type NormalizeResult =
  { book: BookSeed } | { rejected: { isbn: string; title: string; reasons: string[] } };

/** "/authors/OL23919A" → "OL23919A"; anything else → null. */
function olKey(key: string | undefined, kind: "A" | "W"): string | null {
  const id = key?.split("/").pop() ?? "";
  return new RegExp(`^OL\\d+${kind}$`).test(id) ? id : null;
}

/** Spam editions often have spam titles: "((ALL (FAQ’s Guide))) Does Expedia Work 24/7?". */
export function looksLikeSpamTitle(title: string): boolean {
  return (
    looksLikeSpam(title) || /[【】{}~#@]|\(\(|24\/7|phone number|customer service/i.test(title)
  );
}

/**
 * The work's title, unless it's been vandalised: Open Library's work OL103123W (Fahrenheit
 * 451) was renamed "Classic List of Expedia.™ Customer Service Phone Numbers…". A spam
 * work title falls back to the search index's, then to the edition's own title.
 */
export function workTitleOf(
  candidates: readonly (string | undefined)[],
  editionTitle: string,
): string {
  for (const t of candidates) {
    const title = t?.trim();
    if (title && !looksLikeSpamTitle(title)) return title;
  }
  return editionTitle;
}

/** Names Open Library uses when it doesn't know the author, or a publisher typed in. */
const PLACEHOLDER_AUTHORS = new Set(["na", "tbd", "tba", "unknown", "author", "iconreference"]);

const isRealAuthor = (name: string) => name !== "" && !PLACEHOLDER_AUTHORS.has(nameKey(name));

/**
 * The edition's authors, unless the work's authors (from the search index) disagree:
 * 1 in 3 edition records has no authors, and some credit the wrong person (two Freida
 * McFadden editions credited B.A. Paris). When the two lists share nobody, the work's
 * list wins. Placeholders ("n/a", "TBD", a publisher's name) are dropped.
 *
 * From the work's list only its **first** name is taken: that list gathers everyone on
 * any edition of the work, in any language, so after the author come translators
 * (the German *Der große Trip* was credited to its three Spanish translators),
 * illustrators, misspellings and the same author in another script. Real co-authors
 * on such an edition go in credit-fixes.ts (Apollyon).
 */
function authorsOf(details: EditionDetails, hit: SearchHit | null): BookSeedAuthor[] {
  const fromEdition = (details.authors ?? [])
    .map((a) => ({
      name: a.name?.trim() ?? "",
      openLibraryKey: olKey(a.key, "A"),
      role: "AUTHOR" as const,
    }))
    .filter((a) => isRealAuthor(a.name));
  const fromWork = (hit?.work.author_name ?? [])
    .map((name, i) => ({
      name: name.trim(),
      openLibraryKey: olKey(hit?.work.author_key?.[i], "A"),
      role: "AUTHOR" as const,
    }))
    .filter((a) => isRealAuthor(a.name));
  const workAuthor = fromWork.slice(0, 1);
  if (fromEdition.length === 0) return workAuthor;
  if (fromWork.length === 0) return fromEdition;
  const workNames = new Set(fromWork.map((a) => nameKey(a.name)));
  const overlap = fromEdition.some((a) => workNames.has(nameKey(a.name)));
  return overlap ? fromEdition : workAuthor;
}

/**
 * The ISBN-13s an edition record stands for. Its own ISBN-13s when it lists any; only a
 * record without ISBN-13s is identified by its (converted) ISBN-10s. Records sometimes
 * carry another edition's ISBN-10 by mistake: the Estonian Three-Body Problem lists the
 * English Tor edition's 0765377063 next to its own 9789949683659.
 */
export function recordIsbns(details: EditionDetails): Set<string> {
  const isbn13s = (details.isbn_13 ?? []).map(cleanIsbn).filter(isValidIsbn13);
  if (isbn13s.length > 0) return new Set(isbn13s);
  return new Set((details.isbn_10 ?? []).map(cleanIsbn).filter(isValidIsbn10).map(isbn10To13));
}

export interface Duplicate {
  isbn: string;
  title: string;
  reasons: string[];
}

/**
 * One entry per edition before normalizing: by ISBN-13 (ISBN-10s were converted when
 * fetching) and by Open Library edition record, since two ISBNs can lead to the same
 * record. The first entry (sorted by ISBN) wins; the rest are reported as duplicates.
 */
export function dedupeEditions<T extends { isbn: string; details: EditionDetails | null }>(
  entries: readonly T[],
): { kept: T[]; duplicates: Duplicate[] } {
  const byIsbn = new Map<string, string>();
  const byRecord = new Map<string, string>();
  const kept: T[] = [];
  const duplicates: Duplicate[] = [];
  for (const entry of [...entries].sort((a, b) => a.isbn.localeCompare(b.isbn))) {
    const title = entry.details?.title?.trim() ?? "";
    const record = entry.details?.key;
    const same = byIsbn.get(entry.isbn) ?? (record ? byRecord.get(record) : undefined);
    if (same) {
      duplicates.push({ isbn: entry.isbn, title, reasons: [`duplicate edition of ${same}`] });
      continue;
    }
    byIsbn.set(entry.isbn, entry.isbn);
    if (record) byRecord.set(record, entry.isbn);
    kept.push(entry);
  }
  return { kept, duplicates };
}

export function normalizeEdition({
  isbn,
  details,
  work,
  hit,
  shelfwise,
  preview,
}: EditionInput): NormalizeResult {
  const title = details?.title?.trim() ?? "";
  const reject = (reasons: string[]): NormalizeResult => ({ rejected: { isbn, title, reasons } });
  if (!details) return reject(["not found in Open Library"]);

  const reasons: string[] = [];
  if (looksLikeSpamTitle(title)) return reject(["spam title"]);
  // A study guide, summary, thesaurus or abridged edition is not the book itself.
  const notTheBook = notTheBookReason({
    title,
    subtitle: details.subtitle,
    fullTitle: details.full_title,
    editionName: details.edition_name,
    publisher: details.publishers?.[0] ?? hit?.edition.publisher?.[0],
  });
  if (notTheBook) return reject([`not the book itself: ${notTheBook}`]);
  // The Books API sometimes answers with another edition (the English Three-Body Problem's
  // ISBN returned the Estonian one). A record that doesn't list our ISBN isn't ours.
  const isbns = recordIsbns(details);
  if (isbns.size > 0 && !isbns.has(isbn)) {
    return reject([`Open Library returned another edition (${[...isbns].join(", ")})`]);
  }

  const format = toFormat(details.physical_format);
  if (!format) reasons.push(`no paperback/hardcover format (${details.physical_format ?? "none"})`);
  // The record's languages; the search index's for the few records that list none.
  const languageKeys = (details.languages ?? []).map((l) => l.key);
  const languageSource = languageKeys.length > 0 ? languageKeys : (hit?.edition.language ?? []);
  const language = toLanguage(languageSource);
  if (!language) {
    const listed = languageSource.map((key) => key.split("/").pop()).join(", ");
    reasons.push(`not an English or German edition (${listed || "no language"})`);
  }
  const pages = toPages(details.number_of_pages, details.pagination);
  if (!pages) reasons.push("no page count");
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
    !pages ||
    !publishedYear ||
    !hit ||
    "rejected" in description
  ) {
    return reject(reasons);
  }

  const firstYear = hit.work.first_publish_year;
  const editionTexts = [
    details.edition_name,
    details.title,
    details.subtitle,
    details.full_title,
    details.physical_format,
  ];
  const candidate = {
    isbn,
    work: {
      title: workTitleOf([work?.title, hit.work.title], titleWithoutAge(title)),
      openLibraryKey: olKey(details.works?.[0]?.key, "W"),
      firstPublishedYear: firstYear && firstYear >= 1450 && firstYear <= 2100 ? firstYear : null,
    },
    // "Hüter der Erinnerung. ( Ab 12 J.)." → the title; the age goes to readingAgeMin.
    title: titleWithoutAge(title),
    subtitle: details.subtitle?.trim() || null,
    authors,
    description: description.description,
    descriptionSource: description.descriptionSource,
    // Rules over every subject; the catalog subject that found it only breaks ties.
    genre: assignGenre([...(details.subjects ?? []), ...(hit.work.subject ?? [])], {
      prior: hit.genre,
      firstPublishedYear: firstYear,
    }),
    tags,
    format,
    pages,
    language,
    publishedYear,
    publisher,
    priceCents: priceFor(isbn, format),
    stock: stockFor(isbn),
    coverId: pickCoverId({ covers: details.covers, searchCoverId: hit.edition.cover_i }),
    readOnline: readOnlineOf(preview),
    // Edition details (CHECKLIST 25.1), only what the record states.
    editionFeatures: editionFeaturesOf(editionTexts),
    dimensions: dimensionsOf(details.physical_dimensions),
    weightGrams: weightGramsOf(details.weight),
    readingAgeMin: readingAgeMinOf(editionTexts),
    tableOfContents: tableOfContentsOf(details.table_of_contents),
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
