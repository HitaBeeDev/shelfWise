import type { ProductSummary } from "@shelfwise/shared";

import { getBooks } from "@/lib/server-api/get-books";
import { getGenreTree } from "@/lib/server-api/get-genre-tree";

import type { MenuGroup } from "../genres-menu/genres-menu.types";
import { GenresMenu } from "../GenresMenu";

/**
 * Cached like every catalog read, so opening the menu or pointing at genres makes no
 * request.
 */
export async function GenreLinks() {
  const tree = await getGenreTree();
  const groups: MenuGroup[] = tree.map((parent) => ({
    slug: parent.slug,
    name: parent.name,
    genres: [...parent.children]
      .sort((x, y) => y.bookCount - x.bookCount)
      .map(({ slug, name, bookCount }) => ({ slug, name, bookCount })),
  }));
  const entries = await Promise.all(
    groups
      .flatMap((g) => g.genres)
      .map(async ({ slug }) => {
        const { items } = await getBooks({
          genre: slug,
          sort: "bestselling",
          inStock: true,
          limit: 8,
        }).catch(() => ({ items: [] as ProductSummary[] }));
        return [
          slug,
          items.filter((b) => b.coverId !== null || b.coverUrl !== null).slice(0, 2),
        ] as const;
      }),
  );
  return <GenresMenu groups={groups} previews={Object.fromEntries(entries)} />;
}
