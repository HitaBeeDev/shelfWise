import type { Language, ProductSummary } from "@shelfwise/shared";

import { getBook, getBooks, getCollections, getSearchShowcase } from "@/lib/server-api";

/** A staff pick with the staff's own line on why. */
export interface Pick {
  book: ProductSummary;
  note: string;
}

/** A recent arrival with its publication details. */
export interface Release {
  book: ProductSummary;
  publishedYear: number | null;
  publisher: string | null;
}

export type MoodKey = "dark" | "escape" | "think" | "past" | "edge" | "heart";

export interface Mood {
  key: MoodKey;
  /** The search behind it, as run (German pages add "in German"). */
  q: string;
  total: number;
  books: ProductSummary[];
}

/**
 * The moods. Each is a real search backed by a genre the query parser knows (checked
 * against the catalog: every one returns books of that genre).
 */
const MOODS: { key: MoodKey; q: string }[] = [
  { key: "dark", q: "a dark gothic mystery" },
  { key: "escape", q: "fantasy" },
  { key: "think", q: "literary fiction" },
  { key: "past", q: "historical fiction" },
  { key: "edge", q: "psychological thriller" },
  { key: "heart", q: "romance" },
];

const PICKS = 4;
const RELEASES = 3;

const covered = (b: { coverId: number | null; coverUrl: string | null }) =>
  b.coverId !== null || b.coverUrl !== null;

/** One edition per work, in the order given. */
function distinct<T extends { workId: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
}

/**
 * The booksellers' picks: in-stock staff picks with a cover and the staff's note, which is
 * the module's editorial copy. Nothing is written for the page.
 */
export async function loadPicks(): Promise<Pick[]> {
  const { items } = await getCollections();
  const staff = items
    .filter((c) => c.kind === "STAFF_PICKS")
    // The shop's own picks before the critics' lists.
    .toSorted((a, b) => Number(b.slug === "staff-picks") - Number(a.slug === "staff-picks"));
  const entries = staff.flatMap((c) => c.books);
  const picks = entries.filter(
    (e): e is { book: ProductSummary; note: string } =>
      !!e.note && e.book.stock > 0 && covered(e.book),
  );
  return distinct(picks.map((p) => ({ ...p, workId: p.book.workId })))
    .slice(0, PICKS)
    .map(({ book, note }) => ({ book, note }));
}

/** The newest arrivals (the shop's `added` order) with when and by whom they were published. */
export async function loadReleases(): Promise<Release[]> {
  const { items } = await getBooks({ sort: "added", inStock: true, limit: 30 });
  const books = distinct(items).filter(covered).slice(0, RELEASES);
  return Promise.all(
    books.map(async (book) => {
      const full = await getBook(book.slug).catch(() => null);
      return {
        book,
        publishedYear: full?.publishedYear ?? null,
        publisher: full?.publisher ?? null,
      };
    }),
  );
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
        books: [...result.items.filter(covered), ...result.items.filter((b) => !covered(b))].slice(
          0,
          3,
        ),
      };
    }),
  );
  return settled
    .filter((s): s is PromiseFulfilledResult<Mood> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((m) => m.books.length > 0);
}
