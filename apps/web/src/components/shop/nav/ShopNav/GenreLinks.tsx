import { getGenreTree } from "@/lib/server-api/get-genre-tree";

import type { MenuGroup } from "../genres-menu/genres-menu.types";
import { GenresMenu } from "../GenresMenu";

/**
 * In the header of every page, so it reads the genre tree and nothing else: one request
 * per genre here once multiplied every page view (crawlers included) by eleven. The
 * preview covers load in the browser when the menu opens.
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
  return <GenresMenu groups={groups} />;
}
