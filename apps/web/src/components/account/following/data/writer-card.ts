import type { AuthorDetail } from "@shelfwise/shared";

import { genresOf } from "./genres-of";
import { hasArt } from "./has-art";
import type { WriterCard } from "./writer.types";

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
