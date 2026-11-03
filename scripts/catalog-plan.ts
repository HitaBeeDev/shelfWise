// What the seed catalog should contain (CHECKLIST 8.1, docs/DATA_SOURCES.md "Catalog size").
// Read by scripts/fetch-sources.ts (what to ask Open Library for) and the normalizer
// (how many editions to keep). Plain TypeScript, runnable by Node 24 without a build.

/** Editions in the final catalog. The seed fails below `min` and trims above `max`. */
export const CATALOG_SIZE = { min: 300, max: 1_000 } as const;

/**
 * Search results requested per subject and language. Generous on purpose: most Open
 * Library hits are dropped later (no ISBN-13, no page count, not en/de, no description),
 * so 20 subjects × 2 languages × 50 = 2,000 candidates for 300–1,000 editions.
 * That's 40 search.json calls in total: within Open Library's "a few dozen" etiquette.
 */
export const RESULTS_PER_SUBJECT = { eng: 50, ger: 50 } as const;

/** Roughly how the trimmed catalog should split by edition language. */
export const LANGUAGE_MIX = { en: 0.7, de: 0.3 } as const;

/** Genre slugs, matching the shop's genre tree (apps/web/src/mocks/data/catalog-source.ts). */
export type GenreSlug =
  | "mystery"
  | "thriller"
  | "fantasy"
  | "science-fiction"
  | "romance"
  | "literary"
  | "historical"
  | "classics"
  | "history"
  | "science"
  | "biography";

/**
 * The ~20 Open Library subjects to search, and the genre a hit counts toward. Two
 * subjects per genre where possible, so one noisy subject can't empty a genre.
 * `works` = Open Library's work count for that subject in English / German on
 * 2026-11-03 (search.json?subject=…&language=eng|ger), kept to show each one has
 * enough German candidates.
 */
export const SUBJECTS: readonly {
  subject: string;
  genre: GenreSlug;
  works: { eng: number; ger: number };
}[] = [
  {
    subject: "detective and mystery stories",
    genre: "mystery",
    works: { eng: 26_920, ger: 1_399 },
  },
  { subject: "crime", genre: "mystery", works: { eng: 72_679, ger: 4_961 } },
  { subject: "thrillers", genre: "thriller", works: { eng: 76_150, ger: 1_363 } },
  { subject: "suspense", genre: "thriller", works: { eng: 65_112, ger: 1_111 } },
  { subject: "fantasy", genre: "fantasy", works: { eng: 101_106, ger: 2_940 } },
  { subject: "magic", genre: "fantasy", works: { eng: 20_897, ger: 1_753 } },
  { subject: "science fiction", genre: "science-fiction", works: { eng: 74_736, ger: 2_671 } },
  { subject: "dystopias", genre: "science-fiction", works: { eng: 1_092, ger: 92 } },
  { subject: "romance", genre: "romance", works: { eng: 211_569, ger: 6_121 } },
  { subject: "love stories", genre: "romance", works: { eng: 8_184, ger: 414 } },
  { subject: "literary fiction", genre: "literary", works: { eng: 11_342, ger: 619 } },
  { subject: "short stories", genre: "literary", works: { eng: 53_494, ger: 2_472 } },
  { subject: "historical fiction", genre: "historical", works: { eng: 104_894, ger: 2_052 } },
  { subject: "classic literature", genre: "classics", works: { eng: 9_934, ger: 2_043 } },
  { subject: "adventure stories", genre: "classics", works: { eng: 10_492, ger: 628 } },
  { subject: "world war, 1939-1945", genre: "history", works: { eng: 71_968, ger: 14_913 } },
  { subject: "history", genre: "history", works: { eng: 1_379_436, ger: 319_057 } },
  { subject: "popular science", genre: "science", works: { eng: 5_962, ger: 122 } },
  { subject: "autobiography", genre: "biography", works: { eng: 22_380, ger: 1_049 } },
  { subject: "biography", genre: "biography", works: { eng: 444_620, ger: 63_031 } },
];
