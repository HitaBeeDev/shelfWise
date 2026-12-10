import type { DiscoveryQuery } from "../queries.js";
import {
  EXCLUDED_SUBJECTS,
  MODERN_FROM_YEAR,
  OL_LANGUAGE,
  PRINT_FORMATS,
  TIMELESS_GENRES,
} from "./search-vocabulary.js";
import { subjectsFor } from "./subjects.js";

const phrase = (value: string) => `"${value.replace(/["\\]/g, " ").trim()}"`;

/** Looking a book up rather than browsing a shelf. */
export const isLookup = (query: DiscoveryQuery) =>
  Boolean(query.isbn || query.title || query.author || query.text);

/** The `q` clauses: every filter Open Library applies to works. */
export function queryClauses(query: DiscoveryQuery, now: Date): string[] {
  const clauses: string[] = [];
  if (query.isbn) clauses.push(`isbn:${query.isbn.replace(/[^0-9X]/gi, "")}`);
  if (query.text) {
    // Strip query syntax: shoppers' words never become fields, groups or operators.
    const words = query.text
      .replace(/[():"\\[\]{}^~*?!+\-|&/]/g, " ")
      .replace(/\b(?:AND|OR|NOT|TO)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (words) clauses.push(`(${words})`);
  }
  if (query.genre) {
    const subjects = subjectsFor(query.genre);
    if (subjects) clauses.push(`subject:(${subjects.map(phrase).join(" OR ")})`);
  }
  if (!query.genre && query.subjects && query.subjects.length > 0) {
    clauses.push(`subject:(${[...new Set(query.subjects)].map(phrase).join(" OR ")})`);
  }
  if (query.publisher) clauses.push(`publisher:${phrase(query.publisher)}`);
  const formats = query.format
    ? PRINT_FORMATS[query.format]
    : [...PRINT_FORMATS.PAPERBACK, ...PRINT_FORMATS.HARDCOVER];
  clauses.push(`format:(${formats.join(" OR ")})`);

  const languages = query.language ? [query.language] : (["en", "de"] as const);
  clauses.push(
    languages.length === 1
      ? `language:${OL_LANGUAGE[languages[0]!]}`
      : `language:(${languages.map((l) => OL_LANGUAGE[l]).join(" OR ")})`,
  );

  const thisYear = now.getUTCFullYear();
  const lookup = isLookup(query);
  const timeless = query.genre ? TIMELESS_GENRES.has(query.genre) : false;
  // Browsing shows recent books; a lookup finds any age ("Jane Eyre" must find Jane Eyre).
  const from = query.firstPublishedFrom ?? (lookup || timeless ? undefined : MODERN_FROM_YEAR);
  const to = query.firstPublishedTo ?? (from !== undefined ? thisYear : undefined);
  if (from !== undefined || to !== undefined) {
    clauses.push(`first_publish_year:[${from ?? "*"} TO ${to ?? "*"}]`);
  }
  // Without a floor, "newest" puts uncatalogued self-published records first.
  if (query.sort === "newest" && !lookup) clauses.push("readinglog_count:[3 TO *]");
  for (const subject of new Set([...EXCLUDED_SUBJECTS, ...(query.excludeSubjects ?? [])]))
    clauses.push(`-subject:${phrase(subject)}`);
  return clauses;
}
