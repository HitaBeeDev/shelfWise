import type { AuthorDetail, ProductSummary } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { circleComposition, genresOf, initials, pickStarters, writerCard } from "./writers";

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

describe("genresOf", () => {
  it("lists the most frequent genres first, ties by name, two at most", () => {
    const books = [
      book("a", "Thriller"),
      book("b", "Crime"),
      book("c", "Thriller"),
      book("d", "Art"),
    ];
    expect(genresOf(books).map((g) => g.name)).toEqual(["Thriller", "Art"]);
  });
});

describe("writerCard", () => {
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
});

describe("initials", () => {
  it("takes the first and last name's initials, ignoring dots and hyphens", () => {
    expect(initials("J.R.R. Tolkien")).toBe("JT");
    expect(initials("Gabriel García Márquez")).toBe("GM");
    expect(initials("Colette")).toBe("C");
    expect(initials("Jean-Paul Sartre")).toBe("JS");
  });
});

describe("circleComposition", () => {
  it("sets three as profiles, up to twelve as a directory, more as a list", () => {
    expect([1, 3, 4, 12, 13].map(circleComposition)).toEqual([
      "profiles",
      "profiles",
      "directory",
      "directory",
      "list",
    ]);
  });
});

describe("pickStarters", () => {
  const w = (slug: string, photo = false) => ({ slug, photo: photo ? {} : null });
  it("turns daily through the pool and puts writers with portraits first", () => {
    const ranked = [w("a"), w("b", true), w("c"), w("d")];
    expect(pickStarters(ranked, 0, 3).map((x) => x.slug)).toEqual(["b", "a", "c"]);
    expect(pickStarters(ranked, 2, 3).map((x) => x.slug)).toEqual(["b", "c", "d"]);
    expect(pickStarters([], 5)).toEqual([]);
  });
});
