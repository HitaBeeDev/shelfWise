import type { Collection, Language, ProductSummary } from "@shelfwise/shared";

import { getBooks, getCollections, getSearchShowcase } from "@/lib/server-api";

/* All real catalog data; nothing is written for the page. */

export interface Pick {
  book: ProductSummary;
  note: string;
}

export type MoodKey = "think" | "night" | "heart" | "elsewhere" | "challenge" | "past";

export interface Mood {
  key: MoodKey;
  /** As run: German pages add "in German". */
  q: string;
  total: number;
  books: ProductSummary[];
}

/**
 * Each search's results are of one genre (checked against the catalog), so no mood leads
 * somewhere unrelated.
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

function distinct(items: ProductSummary[]): ProductSummary[] {
  const seen = new Set<string>();
  const unique = items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
  return [...unique.filter(covered), ...unique.filter((b) => !covered(b))];
}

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

export async function loadGallery(): Promise<Pick[]> {
  const { items } = await getCollections();
  return picksFrom(items, "STAFF_PICKS", 6);
}

export async function loadFeature() {
  const { items } = await getCollections();
  const club = items.find((c) => c.kind === "BOOK_CLUB");
  const picks = picksFrom(items, "BOOK_CLUB", 6);
  return club && picks.length > 0 ? { collection: club, picks } : null;
}

export async function loadCollections(): Promise<Collection[]> {
  const { items } = await getCollections();
  return items.filter((c) => c.kind !== "BOOK_CLUB" && c.books.some((b) => covered(b.book)));
}

export async function loadBestsellers(limit = 10) {
  const { items } = await getBooks({ sort: "bestselling", inStock: true, limit: 40 });
  return distinct(items).slice(0, limit);
}

/**
 * Open Library's count (D11), rounded down because it varies between requests.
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

/** Run on the server, so switching moods is instant. */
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
 * Booksellers' picks, never presented as personal recommendations. Turns daily (Berlin)
 * and reads the home page's cached `collections.list`, so no extra request.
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
