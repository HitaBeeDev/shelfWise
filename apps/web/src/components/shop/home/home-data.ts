import type { Collection, Language, ProductSummary } from "@shelfwise/shared";

import { getBooks, getCollections, getSearchShowcase } from "@/lib/server-api";

/*
 * ★ Everything the home page shows comes from here, all real catalog data: staff picks
 * with the staff's own notes, the bestselling sort, the shop's collections and real
 * searches for the moods. Nothing is written for the page.
 */

/** A staff pick with the staff's own line on why. */
export interface Pick {
  book: ProductSummary;
  note: string;
}

export type MoodKey = "think" | "night" | "heart" | "elsewhere" | "challenge" | "past";

export interface Mood {
  key: MoodKey;
  /** The search behind it, as run (German pages add "in German"). */
  q: string;
  total: number;
  books: ProductSummary[];
}

/**
 * The moods. Each is a real search whose results are of one genre (checked against the
 * catalog), so no mood leads somewhere unrelated.
 */
const MOODS: { key: MoodKey; q: string }[] = [
  { key: "think", q: "literary fiction" },
  { key: "night", q: "psychological thriller" },
  { key: "heart", q: "romance" },
  { key: "elsewhere", q: "fantasy" },
  { key: "challenge", q: "science" },
  { key: "past", q: "historical fiction" },
];

const covered = (b: { coverId: number | null; coverUrl: string | null }) =>
  b.coverId !== null || b.coverUrl !== null;

/** One edition per work, real covers first. */
function distinct(items: ProductSummary[]): ProductSummary[] {
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  return [...unique.filter(covered), ...unique.filter((b) => !covered(b))];
}

/** Staff picks first, then the critics' lists: in-stock, with a cover and a note. */
function picksFrom(collections: Collection[], kind: Collection["kind"], limit: number): Pick[] {
  const seen = new Set<string>();
  return collections
    .filter((c) => c.kind === kind)
    .toSorted((a, b) => Number(b.slug === "staff-picks") - Number(a.slug === "staff-picks"))
    .flatMap((c) => c.books)
    .filter(
      (e): e is Pick =>
        !!e.note &&
        e.book.stock > 0 &&
        covered(e.book) &&
        !seen.has(e.book.workId) &&
        !!seen.add(e.book.workId),
    )
    .slice(0, limit);
}

/** The gallery: six booksellers' picks. */
export async function loadGallery(): Promise<Pick[]> {
  const { items } = await getCollections();
  return picksFrom(items, "STAFF_PICKS", 6);
}

/** The feature: the book club's picks (up to six, with their notes) and its collection. */
export async function loadFeature() {
  const { items } = await getCollections();
  const club = items.find((c) => c.kind === "BOOK_CLUB");
  const picks = picksFrom(items, "BOOK_CLUB", 6);
  return club && picks.length > 0 ? { collection: club, picks } : null;
}

/** Collections for the spreads, leaving out the book club (it has the feature). */
export async function loadCollections(): Promise<Collection[]> {
  const { items } = await getCollections();
  return items.filter((c) => c.kind !== "BOOK_CLUB" && c.books.some((b) => covered(b.book)));
}

/** The bestsellers: ordered by copies sold over the last 90 days (the catalog's sort). */
export async function loadBestsellers(limit = 10) {
  const { items } = await getBooks({ sort: "bestselling", inStock: true, limit: 40 });
  return distinct(items).slice(0, limit);
}

/**
 * ★ The masthead line (D11): how many recent books there are to discover, Open Library's
 * count for the "Most read" shelf (works first published since 2020 with an English or
 * German print edition), rounded down because it varies between requests. With live
 * discovery off: how many books are in stock in the shop, as before.
 */
export async function loadCatalogLine(): Promise<
  { kind: "live"; atLeast: number } | { kind: "stock"; count: number }
> {
  const live = await getBooks({ shelf: "popular", limit: 1 });
  if (live.catalog.source === "open-library" && live.catalog.matchingWorks) {
    const n = live.catalog.matchingWorks;
    const step = n >= 10_000 ? 1_000 : 100;
    return { kind: "live", atLeast: Math.floor(n / step) * step };
  }
  const { pageInfo } = await getBooks({ inStock: true, limit: 1 });
  return { kind: "stock", count: pageInfo.totalItems };
}

/** Every mood's search, run on the server (cached), so switching moods is instant. */
export async function loadMoods(language: Language): Promise<Mood[]> {
  const settled = await Promise.allSettled(
    MOODS.map(async ({ key, q }): Promise<Mood> => {
      const query = language === "de" ? `${q} in German` : q;
      const result = await getSearchShowcase(query);
      return {
        key,
        q: query,
        total: result.pageInfo.totalItems,
        books: distinct(result.items).slice(0, 3),
      };
    }),
  );
  return settled
    .filter((s): s is PromiseFulfilledResult<Mood> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((m) => m.books.length >= 3);
}

/**
 * ★ The account overview's "Something to discover" (the Reader's Edition): six books from
 * the shop's own curated shelves, one per genre where it can, each with the staff's line.
 * Booksellers' picks, never presented as personal recommendations. The order turns once
 * a day (Berlin), so the edition is a little different each morning, the same all day.
 * Reads the same cached `collections.list` as the home page: no extra request.
 */
export async function loadDiscovery(limit = 6): Promise<Pick[]> {
  const { items } = await getCollections();
  const seen = new Set<string>();
  const all = items
    .flatMap((c) => c.books)
    .filter(
      (e): e is Pick =>
        !!e.note &&
        e.book.stock > 0 &&
        covered(e.book) &&
        !seen.has(e.book.workId) &&
        !!seen.add(e.book.workId),
    );
  if (all.length === 0) return [];
  const day = Math.floor(
    Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" })) / 86_400_000,
  );
  const start = day % all.length;
  const turned = [...all.slice(start), ...all.slice(0, start)];
  // One per genre first, then the rest, so the six aren't all thrillers.
  const genres = new Set<string>();
  const varied = turned.filter(
    (p) => !genres.has(p.book.genre.slug) && !!genres.add(p.book.genre.slug),
  );
  return [...varied, ...turned.filter((p) => !varied.includes(p))].slice(0, limit);
}
