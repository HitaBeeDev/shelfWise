import type { BookFormat, Language } from "@shelfwise/shared";

import type { LiveSort } from "../queries.js";

export const SEARCH_FIELDS = [
  "key",
  "title",
  "author_name",
  "author_key",
  "first_publish_year",
  "subject",
  "readinglog_count",
  "ratings_average",
  "ratings_count",
  "editions",
  "editions.key",
  "editions.title",
  "editions.subtitle",
  "editions.isbn",
  "editions.language",
  "editions.publisher",
  "editions.publish_date",
  "editions.cover_i",
  "editions.format",
].join(",");

export const SORT_PARAM: Record<LiveSort, string> = {
  popular: "readinglog",
  newest: "new",
  title: "title",
};

/** Without a year filter, discovery shows works first published since. */
export const MODERN_FROM_YEAR = 2020;
export const TIMELESS_GENRES = new Set(["classics"]);

/** They flood "fantasy". */
export const EXCLUDED_SUBJECTS = ["manga", "comic books, strips, etc", "graphic novels"];

/**
 * Without a `format:` clause, 11 of 24 default results had no known format and were
 * skipped. The field is tokenised, so "paperback" also matches "trade paperback".
 */
export const PRINT_FORMATS: Record<BookFormat, readonly string[]> = {
  PAPERBACK: [
    "paperback",
    "softcover",
    "taschenbuch",
    "taschenbuchausgabe",
    "broschiert",
    "broschierte",
    "kartoniert",
    "kartonierte",
    "klappenbroschur",
    "broschur",
  ],
  HARDCOVER: ["hardcover", "hardback", "gebunden", "gebundene"],
};

export const OL_LANGUAGE: Record<Language, string> = { en: "eng", de: "ger" };
