import type { AuthorPhoto, ProductSummary } from "@shelfwise/shared";

export type CoverRef = Pick<
  ProductSummary,
  "id" | "slug" | "title" | "authorNames" | "coverId" | "coverUrl" | "genre"
>;

export type GenreRef = { slug: string; name: string };

export interface WriterCard {
  slug: string;
  name: string;
  photo: AuthorPhoto | null;
  bookCount: number;
  genres: GenreRef[];
  covers: CoverRef[];
}
