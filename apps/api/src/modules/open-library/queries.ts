import type { BookFormat, Language } from "@shelfwise/shared";

/*
 * Open Library Search API queries, pure so the exact strings are tested. Checked against
 * the live API on 2026-12-03 (docs/DATA_SOURCES.md "Live catalog"):
 *
 * - `language:` in `q` filters works; `lang=` picks which edition comes back, so the German
 *   Fourth Wing returns with its German ISBN and cover.
 * - `first_publish_year` is the work's first edition, so a 2025 reprint of Jane Eyre isn't
 *   a recent book.
 * - `sort=readinglog` is stable between requests; `trending` changes hourly and would make
 *   page 2 repeat page 1.
 */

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

export type LiveSort = "popular" | "newest" | "title";
const SORT_PARAM: Record<LiveSort, string> = {
  popular: "readinglog",
  newest: "new",
  title: "title",
};

/**
 * Includes the German subjects German editions are tagged with, or German shelves stay
 * empty: `subject:"crime fiction"` alone found 5 German books from 2020 on.
 */
export const GENRE_SUBJECTS: Readonly<Record<string, readonly string[]>> = {
  mystery: ["detective and mystery stories", "crime", "mystery", "krimi", "kriminalroman"],
  thriller: ["thrillers", "thriller", "suspense", "psychological fiction"],
  fantasy: ["fantasy", "magic", "fantasy fiction"],
  "science-fiction": ["science fiction", "dystopias", "science-fiction"],
  romance: ["romance", "love stories", "romance fiction", "liebesroman"],
  literary: ["literary fiction", "short stories", "domestic fiction"],
  historical: ["historical fiction", "historischer roman"],
  classics: ["classic literature", "classics", "adventure stories"],
  history: ["history", "world war, 1939-1945"],
  science: ["popular science", "popular works"],
  biography: ["biography", "autobiography", "memoir", "biographie"],
};
const CHILDREN: Readonly<Record<string, readonly string[]>> = {
  fiction: [
    "mystery",
    "thriller",
    "fantasy",
    "science-fiction",
    "romance",
    "literary",
    "historical",
    "classics",
  ],
  "non-fiction": ["history", "science", "biography"],
};

/**
 * The shop has no psychology or philosophy genre, but non-fiction should hold those books.
 */
const PARENT_EXTRAS: Readonly<Record<string, readonly string[]>> = {
  "non-fiction": ["psychology", "philosophy", "self-help", "essays"],
};

export function subjectsFor(genre: string): string[] | null {
  const slugs = CHILDREN[genre] ?? [genre];
  const subjects = [
    ...slugs.flatMap((slug) => GENRE_SUBJECTS[slug] ?? []),
    ...(PARENT_EXTRAS[genre] ?? []),
  ];
  return subjects.length > 0 ? [...new Set(subjects)] : null;
}

/**
 * Dark romance is filed under "suspense", romantasy under "fantasy", so these are kept off
 * the other Discover shelves (three of the first five Discover books were romance this
 * way). Applied to results, not the query: as `-subject:` clauses they made each shelf's
 * search take 4–9 s.
 */
const ROMANCE_FIRST = ["romance", "love stories", "liebesroman", "romantic suspense"];
const OFF_THE_FRONT_TABLE = ["juvenile fiction", "juvenile literature", "poetry"];
/**
 * Kept off Discover only (a Notion Press novel once led it). Matched after the search: as
 * `-publisher:` clauses the query took over 10 s and failed.
 */
export const SELF_PUBLISHING = [
  "independently published",
  "notion press",
  "createspace independent publishing platform",
  "createspace",
  "lulu.com",
  "lulu press",
  "books on demand",
];

export function selfPublished(publisher: string | null | undefined): boolean {
  const name = publisher?.toLowerCase().trim();
  return Boolean(name && SELF_PUBLISHING.some((p) => name === p || name.startsWith(`${p},`)));
}

export interface DiscoverShelf {
  key: string;
  subjects: readonly string[];
  /** Filtered after the search. */
  exclude: readonly string[];
  /** In the query itself; one or two at most, since each slows Open Library down. */
  without?: readonly string[];
}

export function carriesAny(
  subjects: readonly string[] | undefined,
  phrases: readonly string[],
): boolean {
  if (!subjects?.length || phrases.length === 0) return false;
  const text = subjects.map((s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  return phrases.some((p) => text.some((t) => t.includes(` ${p.toLowerCase()} `)));
}

/**
 * Discover (D11) deals these round-robin, because Open Library's most-read recent books
 * are mostly romance and a bookshop's front table isn't. Never more than six: a page is 6
 * searches plus one Books API call, which fits the rate limiter's 3 s wait.
 */
export const DISCOVER_SHELVES: readonly DiscoverShelf[] = [
  {
    key: "modern-fiction",
    subjects: ["literary fiction", "domestic fiction", ...GENRE_SUBJECTS.historical!],
    exclude: [...ROMANCE_FIRST, ...OFF_THE_FRONT_TABLE, "fantasy", "horror"],
  },
  {
    key: "crime",
    subjects: [...GENRE_SUBJECTS.mystery!, "thrillers", "thriller"],
    // Filtering afterwards left nothing: 7 of 8 most-read "thrillers" were romance.
    without: ["romance"],
    exclude: [...ROMANCE_FIRST, ...OFF_THE_FRONT_TABLE, "science fiction", "fantasy"],
  },
  {
    key: "lives",
    subjects: GENRE_SUBJECTS.biography!,
    exclude: [...ROMANCE_FIRST, ...OFF_THE_FRONT_TABLE],
  },
  {
    key: "speculative",
    subjects: [...GENRE_SUBJECTS.fantasy!, ...GENRE_SUBJECTS["science-fiction"]!],
    exclude: [...ROMANCE_FIRST, ...OFF_THE_FRONT_TABLE],
  },
  {
    key: "ideas",
    subjects: [
      ...GENRE_SUBJECTS.history!,
      ...GENRE_SUBJECTS.science!,
      "psychology",
      "philosophy",
      "essays",
    ],
    exclude: [...ROMANCE_FIRST, ...OFF_THE_FRONT_TABLE, "fiction"],
  },
  { key: "romance", subjects: GENRE_SUBJECTS.romance!, exclude: OFF_THE_FRONT_TABLE },
];

/**
 * First match in GENRE_SUBJECTS order, else `fallback`, else "fiction" when a subject says
 * it's a novel. Null means not shelved.
 */
export function genreOf(subjects: readonly string[], fallback: string | null): string | null {
  const lower = new Set(subjects.map((s) => s.toLowerCase().trim()));
  for (const [genre, list] of Object.entries(GENRE_SUBJECTS)) {
    if (list.some((s) => lower.has(s))) return genre;
  }
  if (PARENT_EXTRAS["non-fiction"]!.some((s) => lower.has(s))) return "non-fiction";
  if (fallback && (GENRE_SUBJECTS[fallback] || CHILDREN[fallback])) return fallback;
  return [...lower].some((s) => /\b(?:fiction|novel|roman)\b/.test(s)) ? "fiction" : null;
}

/** Without a year filter, discovery shows works first published since. */
export const MODERN_FROM_YEAR = 2020;
const TIMELESS_GENRES = new Set(["classics"]);

/** They flood "fantasy". */
const EXCLUDED_SUBJECTS = ["manga", "comic books, strips, etc", "graphic novels"];

/**
 * Without a `format:` clause, 11 of 24 default results had no known format and were
 * skipped. The field is tokenised, so "paperback" also matches "trade paperback".
 */
const PRINT_FORMATS: Record<BookFormat, readonly string[]> = {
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

export interface DiscoveryQuery {
  text?: string;
  title?: string;
  author?: string;
  isbn?: string;
  publisher?: string;
  genre?: string;
  subjects?: readonly string[];
  excludeSubjects?: readonly string[];
  language?: Language;
  format?: BookFormat;
  firstPublishedFrom?: number;
  firstPublishedTo?: number;
  sort: LiveSort;
  page: number;
  limit: number;
}

const OL_LANGUAGE: Record<Language, string> = { en: "eng", de: "ger" };

const phrase = (value: string) => `"${value.replace(/["\\]/g, " ").trim()}"`;

/**
 * Always limited to English or German editions. `now` caps the recency window so
 * future-dated records are excluded.
 */
export function searchParams(query: DiscoveryQuery, now = new Date()): URLSearchParams {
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
  const lookup = Boolean(query.isbn || query.title || query.author || query.text);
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

  const params = new URLSearchParams({
    q: clauses.join(" AND ").replace(/ AND -/g, " -"),
    fields: SEARCH_FIELDS,
    sort: SORT_PARAM[query.sort],
    page: String(query.page),
    limit: String(query.limit),
  });
  if (query.title) params.set("title", query.title);
  if (query.author) params.set("author", query.author);
  // A preference, not a filter. English first when both are allowed, so a work with
  // English and Italian editions isn't returned (and then dropped) as the Italian one.
  params.set("lang", query.language ?? "en");
  if (lookup && query.sort === "popular" && (query.text || query.title)) params.delete("sort");
  return params;
}
