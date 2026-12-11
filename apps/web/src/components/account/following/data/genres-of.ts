import type { ProductSummary } from "@shelfwise/shared";

import type { GenreRef } from "./writer.types";

export function genresOf(books: readonly Pick<ProductSummary, "genre">[], max = 2): GenreRef[] {
  const counts = new Map<string, GenreRef & { n: number }>();
  for (const b of books) {
    const seen = counts.get(b.genre.slug);
    counts.set(b.genre.slug, { slug: b.genre.slug, name: b.genre.name, n: (seen?.n ?? 0) + 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, max)
    .map(({ slug, name }) => ({ slug, name }));
}
