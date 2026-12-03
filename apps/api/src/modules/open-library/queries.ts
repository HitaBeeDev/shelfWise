import type { BookFormat, Language } from "@shelfwise/shared";

/*
 * Open Library Search API queries (https://openlibrary.org/dev/docs/api/search), built as
 * pure functions so the exact query strings are tested. Syntax checked against the live
 * API on 2026-12-03 (docs/DATA_SOURCES.md "Live catalog"):
 *
 * - `language:eng` / `language:ger` in `q` keeps works with an edition in that language,
 *   and `lang=en|de` makes the edition returned in `editions` one in that language: the
 *   German Fourth Wing comes back as the dtv edition with its German ISBN and cover.
 * - `first_publish_year` is the work's first publication in any edition, so a 2025
 *   reprint of Jane Eyre is not a recent book. The edition's own date is `publish_date`.
 * - `sort=readinglog` (most read by Open Library members) is stable between requests, so
 *   page 2 never repeats page 1; `trending` changes hourly and would.
 */

/** Fields a search result carries: one work, plus its best edition in the asked language. */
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

/** Sorts the Search API supports that the shop uses. */
export type LiveSort = "popular" | "newest" | "title";
const SORT_PARAM: Record<LiveSort, string> = {
  popular: "readinglog",
  newest: "new",
  title: "title",
};

/**
 * The shop's genres → Open Library subjects. English library subjects plus the German ones
 * German editions are tagged with (Krimi, Liebesroman), so German shelves aren't empty:
 * `subject:"crime fiction"` alone found 5 German books from 2020 on. Parents ("fiction")
 * search all their children's subjects.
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
 * Subjects a parent genre covers beyond its children: the shop has no psychology or
 * philosophy genre, but its non-fiction shelf should hold those books.
 */
const PARENT_EXTRAS: Readonly<Record<string, readonly string[]>> = {
  "non-fiction": ["psychology", "philosophy", "self-help", "essays"],
};

/** Subjects for a genre slug (a parent: its children's), or null for a genre we don't map. */
export function subjectsFor(genre: string): string[] | null {
  const slugs = CHILDREN[genre] ?? [genre];
  const subjects = [
    ...slugs.flatMap((slug) => GENRE_SUBJECTS[slug] ?? []),
    ...(PARENT_EXTRAS[genre] ?? []),
  ];
  return subjects.length > 0 ? [...new Set(subjects)] : null;
}

/**
 * Subjects that make a book romance first, whatever else it's tagged: dark romance is
 * filed under "suspense" and "psychological fiction", romantasy under "fantasy". Kept off
 * the Discover shelves that aren't romance, so romance has one shelf, not four
 * (2026-12-03: three of the first five Discover books were romance by this route).
 */
// Phrases match as whole words inside longer subjects ("romance" also finds "Romance
// fiction"; "fiction" isn't "nonfiction"). Applied to the results, not the query: as
// `-subject:` clauses they made each shelf's search 4–9 s and Discover time out.
const ROMANCE_FIRST = ["romance", "love stories", "liebesroman", "romantic suspense"];
/** Kinds a front table leaves to their own shelves: children's books and verse. */
const OFF_THE_FRONT_TABLE = ["juvenile fiction", "juvenile literature", "poetry"];
/**
 * Self-publishing platforms: a few of their books gather large reading logs on Open
 * Library (a Notion Press novel led Discover, 2026-12-03), but a curated front table is
 * books a publisher chose. Discover only, and matched on the edition shown, after the
 * search: as `-publisher:` clauses the query took over 10 s and failed. A search or a
 * shelf still finds them.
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

/** Whether an edition's publisher is a self-publishing platform (SELF_PUBLISHING). */
export function selfPublished(publisher: string | null | undefined): boolean {
  const name = publisher?.toLowerCase().trim();
  return Boolean(name && SELF_PUBLISHING.some((p) => name === p || name.startsWith(`${p},`)));
}

export interface DiscoverShelf {
  key: string;
  subjects: readonly string[];
  /** Works carrying any of these are someone else's shelf (`carriesAny`, after the search). */
  exclude: readonly string[];
  /**
   * Left out by the search itself, for a shelf whose most-read results are mostly another
   * genre: one or two clauses at most, each slows Open Library down.
   */
  without?: readonly string[];
}

/** Whether any subject contains one of the phrases as whole words, case ignored. */
export function carriesAny(
  subjects: readonly string[] | undefined,
  phrases: readonly string[],
): boolean {
  if (!subjects?.length || phrases.length === 0) return false;
  const text = subjects.map((s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  return phrases.some((p) => text.some((t) => t.includes(` ${p.toLowerCase()} `)));
}

/**
 * ★ Discover (D11): "All books" with no shelf picked is a mix of six shelves, a few books
 * from each per page, dealt round-robin in this order, so a row of five on a wide screen
 * is literary fiction, crime, a life, fantasy or science fiction, and an idea book;
 * romance opens the next row. Open Library's most-read books of recent years are mostly
 * romance and romantasy; a bookshop's front table isn't. Six shelves, never more: a new
 * page is 6 searches and one Books API call, which fits the rate limiter's 3 s wait.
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
    // The most-read "thrillers" are dark romance: filtered afterwards, nothing was left
    // (7 of 8 tagged romance, 2026-12-03).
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
 * The genre a result belongs to: the first genre (in GENRE_SUBJECTS order) one of whose
 * subjects the work carries; else `fallback` (the genre being browsed, parents included);
 * else "fiction" when a subject says it's a novel; else null (not shelved).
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

/** Recent books first: without a year filter, discovery shows works first published since. */
export const MODERN_FROM_YEAR = 2020;
/** Genres whose point is older books: no recency floor. */
const TIMELESS_GENRES = new Set(["classics"]);

/** Kinds of book a bookshop shelf doesn't mix in with novels (they flood "fantasy"). */
const EXCLUDED_SUBJECTS = ["manga", "comic books, strips, etc", "graphic novels"];

/**
 * ★ Print editions that state their format. `format:` matches the edition, so the edition
 * returned for a work is one whose format Open Library knows: without it, 11 of 24 results
 * on the default page had none and were skipped (checked 2026-12-03). Single words: the
 * field is tokenised, so "paperback" also matches "trade paperback". English and German
 * spellings, as toFormat() reads them.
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
  /** Free text: Open Library's own relevance across title, author and subjects. */
  text?: string;
  title?: string;
  author?: string;
  isbn?: string;
  publisher?: string;
  genre?: string;
  /** Subjects to match instead of a genre's (a Discover shelf). */
  subjects?: readonly string[];
  /** Subjects a work must not carry (a Discover shelf's `without`). */
  excludeSubjects?: readonly string[];
  language?: Language;
  /** Only editions of this format; without it, any print edition with a stated format. */
  format?: BookFormat;
  /** First publication of the work, inclusive. */
  firstPublishedFrom?: number;
  firstPublishedTo?: number;
  sort: LiveSort;
  page: number;
  limit: number;
}

const OL_LANGUAGE: Record<Language, string> = { en: "eng", de: "ger" };

/** Quotes a value for the Solr query (`subject:"love stories"`). */
const phrase = (value: string) => `"${value.replace(/["\\]/g, " ").trim()}"`;

/**
 * The `search.json` parameters for a discovery query. Every query is limited to English
 * or German editions (both when no language is given), and excludes manga and comics.
 * `now` is only for the recency window's upper bound (no future-dated records).
 */
export function searchParams(query: DiscoveryQuery, now = new Date()): URLSearchParams {
  const clauses: string[] = [];
  if (query.isbn) clauses.push(`isbn:${query.isbn.replace(/[^0-9X]/gi, "")}`);
  if (query.text) {
    // Shopper words, never query syntax: no fields, groups, wildcards or AND/OR/NOT.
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
  // Browsing shows recent books unless the shopper picks years; a lookup by title, author,
  // ISBN or words finds a book of any age (searching "Jane Eyre" must find Jane Eyre).
  const from = query.firstPublishedFrom ?? (lookup || timeless ? undefined : MODERN_FROM_YEAR);
  const to = query.firstPublishedTo ?? (from !== undefined ? thisYear : undefined);
  if (from !== undefined || to !== undefined) {
    clauses.push(`first_publish_year:[${from ?? "*"} TO ${to ?? "*"}]`);
  }
  // "Newest" without a floor puts uncatalogued self-published records first: ask for books
  // at least a few Open Library members logged.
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
  // The edition returned per work: one in this language when the work has one. A
  // preference, not a filter: with both languages allowed, English first, so a work with
  // English and Italian editions isn't shown (and then dropped) as the Italian one.
  params.set("lang", query.language ?? "en");
  // A lookup ranks by match quality, not popularity, unless a sort was asked for.
  if (lookup && query.sort === "popular" && (query.text || query.title)) params.delete("sort");
  return params;
}
