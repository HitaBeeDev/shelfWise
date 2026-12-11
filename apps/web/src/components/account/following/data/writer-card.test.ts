import type { AuthorDetail, ProductSummary } from "@shelfwise/shared";
import { expect, it } from "vitest";

import { writerCard } from "./writer-card";

const book = (id: string, genre: string, coverId: number | null = null) =>
  ({
    id,
    slug: id,
    title: id,
    authorNames: "A",
    coverId,
    coverUrl: null,
    genre: { slug: genre.toLowerCase(), name: genre },
  }) as ProductSummary;

it("keeps real counts and puts books with artwork first", () => {
  const detail = {
    slug: "x",
    name: "X",
    photo: null,
    books: [book("plain", "Fantasy"), book("art", "Fantasy", 12)],
  } as unknown as AuthorDetail;
  const card = writerCard(detail);
  expect(card.bookCount).toBe(2);
  expect(card.covers.map((c) => c.id)).toEqual(["art", "plain"]);
  expect(card.genres).toEqual([{ slug: "fantasy", name: "Fantasy" }]);
});
