import {
  type BookFormat,
  isBoxSet,
  isFlaggedCover,
  isValidIsbn13,
  type Language,
  notTheBookReason,
  toFormat,
  toLanguage,
  toPages,
  toTags,
  toYear,
} from "@shelfwise/shared";

import type { ProviderBook } from "./book-provider.js";
import { genreOf } from "./queries.js";

/*
 * Open Library records → ProviderBook, or the reason one can't be sold. Pure. The same
 * quality rules as the seed (packages/shared/src/catalog-rules.ts), applied to each
 * result as it is shown, never by fetching extra pages to replace what they drop.
 *
 * A search result says which edition matches; the Books API (one batched call per page)
 * says what that edition is. The edition's own record wins: its page count (the German
 * Fourth Wing has 768 pages, the work's median says 522), format, date and cover. Nothing
 * missing is filled in: no format stated → not shown, rather than guessed "paperback".
 */

/** One work from `search.json` with the fields in SEARCH_FIELDS. */
export interface SearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  author_key?: string[];
  first_publish_year?: number;
  subject?: string[];
  readinglog_count?: number;
  editions?: { docs?: SearchEdition[] };
}

export interface SearchEdition {
  key?: string;
  title?: string;
  subtitle?: string;
  isbn?: string[];
  language?: string[];
  publisher?: string[];
  publish_date?: string[];
  cover_i?: number;
  /** The edition's stated format; a string or a list, depending on the record. */
  format?: string | string[];
}

/** An edition from the Books API (`/api/books?jscmd=details`), the parts we read. */
export interface EditionDetails {
  title?: unknown;
  subtitle?: unknown;
  physical_format?: unknown;
  number_of_pages?: unknown;
  pagination?: unknown;
  publish_date?: unknown;
  publishers?: unknown;
  languages?: { key?: unknown }[];
  covers?: unknown;
  description?: unknown;
  isbn_13?: unknown;
  authors?: { key?: unknown; name?: unknown }[];
  works?: { key?: unknown }[];
}

export type Normalized = { ok: true; book: ProviderBook } | { ok: false; reason: string };

/** Pages a sellable book has: a 16-page picture book counts, a 9,999 data error doesn't. */
const PAGES = { min: 16, max: 3_000 } as const;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** The first valid ISBN-13 of the edition (its record first, then the search index). */
export function editionIsbn(edition: SearchEdition, details?: EditionDetails): string | null {
  const fromDetails = Array.isArray(details?.isbn_13) ? (details.isbn_13 as unknown[]) : [];
  for (const raw of [...fromDetails, ...(edition.isbn ?? [])]) {
    if (typeof raw === "string" && /^97[89]\d{10}$/.test(raw) && isValidIsbn13(raw)) return raw;
  }
  return null;
}

/**
 * A search result + its edition's record → a book the shop can show, or why not.
 * `language`: the shelf's language (the edition must be in it); `genre`: the genre being
 * browsed, used when the subjects name none of ours; `thisYear`: future-dated records out.
 */
export function normalizeResult(
  doc: SearchDoc,
  details: EditionDetails | undefined,
  options: { language?: Language; genre?: string | null; thisYear: number },
): Normalized {
  const edition = doc.editions?.docs?.[0];
  const workKey = doc.key?.replace("/works/", "");
  if (!edition || !workKey) return { ok: false, reason: "no edition" };
  const editionKey = edition.key?.replace("/books/", "") ?? "";
  if (!details) return { ok: false, reason: "edition record unavailable" };

  const isbn = editionIsbn(edition, details);
  if (!isbn) return { ok: false, reason: "no ISBN-13" };

  // Language: the edition's own record decides; a work having a German edition doesn't
  // make this one German.
  const languageKeys = (details.languages ?? [])
    .map((l) => (typeof l.key === "string" ? l.key : ""))
    .filter(Boolean);
  const language = toLanguage(languageKeys.length > 0 ? languageKeys : (edition.language ?? []));
  if (!language) return { ok: false, reason: "not an English or German edition" };
  if (options.language && language !== options.language) {
    return { ok: false, reason: `edition is in ${language}, not ${options.language}` };
  }

  // The edition's own cover only: a German edition shown with the English artwork is wrong.
  const covers = Array.isArray(details.covers)
    ? (details.covers as unknown[]).filter((c): c is number => typeof c === "number" && c > 0)
    : [];
  // A cover taken out after review (FLAGGED_COVERS) gives way to another of the edition's
  // own; with none, the flagged one is kept as the record says and never shown.
  const candidates = [
    ...(edition.cover_i && edition.cover_i > 0 ? [edition.cover_i] : []),
    ...covers,
  ];
  const coverId = candidates.find((id) => !isFlaggedCover(id)) ?? candidates[0];
  if (!coverId) return { ok: false, reason: "no edition cover" };

  // The edition's record first, else the search index's value for the same edition.
  const statedFormat =
    str(details.physical_format) ??
    str(Array.isArray(edition.format) ? edition.format[0] : edition.format);
  const format: BookFormat | null = toFormat(statedFormat);
  if (!format) {
    return {
      ok: false,
      reason: statedFormat ? `not a print edition (${statedFormat})` : "format not stated",
    };
  }

  const pages = toPages(
    typeof details.number_of_pages === "number" ? details.number_of_pages : null,
    str(details.pagination),
  );
  if (!pages) return { ok: false, reason: "page count not stated" };
  if (pages < PAGES.min || pages > PAGES.max) return { ok: false, reason: `${pages} pages` };

  const publishedYear = toYear(str(details.publish_date) ?? edition.publish_date?.[0]);
  if (!publishedYear) return { ok: false, reason: "edition date not stated" };
  const firstPublishedYear = doc.first_publish_year ?? null;
  if (publishedYear > options.thisYear + 1) {
    return { ok: false, reason: `edition dated ${publishedYear}` };
  }
  // An edition can't come out before the work first did: one of the two dates is wrong.
  if (firstPublishedYear && publishedYear < firstPublishedYear) {
    return { ok: false, reason: "edition dated before the work" };
  }

  const publisher =
    (Array.isArray(details.publishers) ? str(details.publishers[0]) : null) ??
    str(edition.publisher?.[0]);
  if (!publisher) return { ok: false, reason: "no publisher" };

  const title = str(details.title) ?? str(edition.title);
  const workTitle = str(doc.title) ?? title;
  if (!title || !workTitle) return { ok: false, reason: "no title" };
  const subtitle = str(details.subtitle) ?? str(edition.subtitle);
  const notTheBook = notTheBookReason({ title, subtitle, fullTitle: workTitle, publisher });
  if (notTheBook) return { ok: false, reason: notTheBook };
  if (isBoxSet(title) || isBoxSet(workTitle)) return { ok: false, reason: "box set" };

  const authors = editionAuthors(doc, details);
  if (authors.length === 0) return { ok: false, reason: "no author" };

  const subjects = doc.subject ?? [];
  const tags = toTags(subjects);
  return {
    ok: true,
    book: {
      workKey,
      editionKey,
      isbn,
      title,
      subtitle,
      workTitle,
      authors,
      language,
      format,
      pages,
      firstPublishedYear,
      publishedYear,
      publisher: publisher.slice(0, 200),
      coverId,
      description: matchingDescription(descriptionOf(details.description), language),
      tags,
      // Cleaned tags too: "Fiction, thrillers, suspense" is one raw subject, "thrillers" a tag.
      genre: genreOf([...subjects, ...tags], options.genre ?? null),
      readers: doc.readinglog_count ?? 0,
    },
  };
}

/** The text, unless it's plainly in the other language than the edition. */
function matchingDescription(text: string | undefined, language: Language): string | null {
  if (!text) return null;
  const said = textLanguage(text);
  return said === null || said === language ? text : null;
}

/**
 * The book's authors: the work's credits (the search index's names, which are clean),
 * narrowed to the ones the edition's own record credits, matched by author key. The index
 * lists everyone credited on any edition of the work (a special edition's seller, "Leigh
 * Bardugo, LitJoy"), so the edition decides who is credited; but an edition record's names
 * can be wrong ("A. H" for Ana Huang), so the names come from the work. When the two
 * share no author key, the work's credits stand.
 */
export function editionAuthors(
  doc: SearchDoc,
  details: EditionDetails | undefined,
): { name: string; key: string | null }[] {
  const work = (doc.author_name ?? [])
    .map((name, i) => ({ name: name.trim(), key: doc.author_key?.[i] ?? null }))
    .filter((a, i, all) => a.name && all.findIndex((b) => b.name === a.name) === i);
  const editionKeys = new Set(
    (details?.authors ?? []).flatMap((a) =>
      typeof a.key === "string" ? [a.key.replace("/authors/", "")] : [],
    ),
  );
  const credited = work.filter((a) => a.key !== null && editionKeys.has(a.key));
  return credited.length > 0 ? credited : work;
}

/**
 * Open Library descriptions are a string or `{ value }`, often with a markdown source
 * note ("([source][1])", "[1]: https://…") or a "----------" section of links after the
 * text. Those go; the text stays.
 */
export function descriptionOf(raw: unknown): string | undefined {
  const text =
    typeof raw === "string"
      ? raw
      : raw && typeof raw === "object" && typeof (raw as { value?: unknown }).value === "string"
        ? (raw as { value: string }).value
        : "";
  const cleaned = text
    .split(/\n-{3,}\s*\n/)[0]!
    .replace(/\(\[source\]\[\d+\]\)/gi, "")
    .replace(/^\s*\[\d+\]:\s*\S+.*$/gm, "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned ? cleaned.slice(0, 10_000) : undefined;
}

const GERMAN_WORDS =
  /\b(?:und|der|die|das|nicht|ist|mit|sich|auf|eine?|dem|den|zu|von|für|wird|auch)\b/gi;
const ENGLISH_WORDS = /\b(?:and|the|of|to|is|with|her|his|that|for|in|a|an|this|from|will)\b/gi;

/**
 * "en", "de" or null (too short or mixed to tell) for a description, by counting common
 * function words. Enough to keep a work's English blurb off a German edition's page:
 * Open Library's work descriptions are mostly English, whatever the edition.
 */
export function textLanguage(text: string): Language | null {
  const de = text.match(GERMAN_WORDS)?.length ?? 0;
  const en = text.match(ENGLISH_WORDS)?.length ?? 0;
  if (de + en < 8) return null;
  if (de >= en * 2) return "de";
  if (en >= de * 2) return "en";
  return null;
}
