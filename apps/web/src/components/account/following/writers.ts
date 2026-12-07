import type { AuthorDetail, AuthorPhoto, ProductSummary } from "@shelfwise/shared";

/*
 * ★ The Writers' Circle's pure rules: what a writer's card says (from real catalog
 * data only), how the circle is set as it grows, and which writers to suggest.
 */

export type CoverRef = Pick<
  ProductSummary,
  "id" | "slug" | "title" | "authorNames" | "coverId" | "coverUrl" | "genre"
>;

/** A writer as the page shows them: name, portrait (or none), and their books here. */
export interface WriterCard {
  slug: string;
  name: string;
  photo: AuthorPhoto | null;
  /** Active editions in the shop credited to them. */
  bookCount: number;
  /** Their books' genres, most frequent first, at most two (named in the page's language). */
  genres: { slug: string; name: string }[];
  /** A few of their books, newest first, ones with artwork first. */
  covers: CoverRef[];
}

/** The genres a writer's books are filed under, most frequent first (ties by name). */
export function genresOf(
  books: readonly Pick<ProductSummary, "genre">[],
  max = 2,
): { slug: string; name: string }[] {
  const counts = new Map<string, { slug: string; name: string; n: number }>();
  for (const b of books) {
    const seen = counts.get(b.genre.slug);
    counts.set(b.genre.slug, { slug: b.genre.slug, name: b.genre.name, n: (seen?.n ?? 0) + 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, max)
    .map(({ slug, name }) => ({ slug, name }));
}

const hasArt = (b: Pick<ProductSummary, "coverId" | "coverUrl">) => !!(b.coverUrl ?? b.coverId);

/** The card for an author's detail: their real books, genres and portrait. */
export function writerCard(detail: AuthorDetail, covers = 5): WriterCard {
  return {
    slug: detail.slug,
    name: detail.name,
    photo: detail.photo,
    bookCount: detail.books.length,
    genres: genresOf(detail.books),
    covers: [...detail.books.filter(hasArt), ...detail.books.filter((b) => !hasArt(b))]
      .slice(0, covers)
      .map(({ id, slug, title, authorNames, coverId, coverUrl, genre }) => ({
        id,
        slug,
        title,
        authorNames,
        coverId,
        coverUrl,
        genre,
      })),
  };
}

/** A name's initials for the typographic portrait: "J.R.R. Tolkien" → "JT". */
export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/**
 * How the circle is set: up to three writers as spacious profiles, up to twelve as a
 * directory of portraits, more as a compact list.
 */
export type CircleComposition = "profiles" | "directory" | "list";
export const circleComposition = (count: number): CircleComposition =>
  count <= 3 ? "profiles" : count <= 12 ? "directory" : "list";

/**
 * The writers suggested to a new circle: from the authors with the most books in the
 * shop (a real catalog fact, not personalised), the first `pool` taken, turned daily
 * so the page changes, writers with a portrait first. `day` is days since the epoch.
 */
export function pickStarters<T extends { slug: string; photo: unknown }>(
  ranked: readonly T[],
  day: number,
  count = 5,
): T[] {
  if (ranked.length === 0) return [];
  const start = day % ranked.length;
  const turned = [...ranked.slice(start), ...ranked.slice(0, start)];
  return [...turned.filter((w) => w.photo), ...turned.filter((w) => !w.photo)].slice(0, count);
}
