import { GENRE_SUBJECTS } from "./subjects.js";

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
