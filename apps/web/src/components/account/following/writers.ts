import type { AuthorDetail, AuthorPhoto, ProductSummary } from "@shelfwise/shared";

export type CoverRef = Pick<
  ProductSummary,
  "id" | "slug" | "title" | "authorNames" | "coverId" | "coverUrl" | "genre"
>;

export interface WriterCard {
  slug: string;
  name: string;
  photo: AuthorPhoto | null;
  bookCount: number;
  genres: { slug: string; name: string }[];
  covers: CoverRef[];
}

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

/** "J.R.R. Tolkien" → "JT". */
export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export type CircleComposition = "profiles" | "directory" | "list";
export const circleComposition = (count: number): CircleComposition =>
  count <= 3 ? "profiles" : count <= 12 ? "directory" : "list";

/**
 * Turned daily so the page changes. `day` is days since the epoch.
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
