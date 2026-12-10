import { genreTier, suggestGenres } from "@shelfwise/shared";

import { escapeLike } from "../../../common/sql.js";
import { authorTier, TYPO_TIER } from "./author-tier.js";

describe("authorTier", () => {
  it("ranks the start of the name, then a later word, then a misspelt name", () => {
    expect(authorTier("agat", "Agatha Christie")).toBe(0);
    expect(authorTier("tolk", "J.R.R. Tolkien")).toBe(1);
    expect(authorTier("ruiz zaf", "Carlos Ruiz Zafón")).toBe(1);
    expect(authorTier("Tolkein", "J.R.R. Tolkien")).toBe(TYPO_TIER + 1);
  });

  it("ignores case and accents", () => {
    expect(authorTier("SUSKIND", "Patrick Süskind")).toBe(1);
    expect(authorTier("zafon", "Carlos Ruiz Zafón")).toBe(1);
  });

  it("never matches text in the middle of a word, or an unrelated name", () => {
    expect(authorTier("der", "Laura Ingalls Wilder")).toBeNull();
    expect(authorTier("murak", "Holly Jackson")).toBeNull();
  });
});

describe("escapeLike", () => {
  it("makes LIKE wildcards literal", () => {
    expect(escapeLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
    expect(escapeLike("Hobbit")).toBe("Hobbit");
  });
});

describe("genre suggestions (packages/shared)", () => {
  const genres = [
    { slug: "fiction", name: "Fiction", bookCount: 300 },
    { slug: "non-fiction", name: "Non-fiction", bookCount: 100 },
    { slug: "history", name: "History", bookCount: 13 },
    { slug: "mystery", name: "Mystery & Crime", bookCount: 32 },
    { slug: "science-fiction", name: "Science Fiction", bookCount: 53 },
    { slug: "science", name: "Popular Science", bookCount: 27 },
    { slug: "fantasy", name: "Fantasy", bookCount: 62 },
    { slug: "poetry", name: "Poetry", bookCount: 0 },
  ];
  const slugs = (q: string) => suggestGenres(q, genres).map((g) => g.slug);
  const genre = (slug: string) => genres.find((g) => g.slug === slug)!;

  it("matches the name, then another name, then a later word", () => {
    expect(genreTier("myst", genre("mystery"))).toBe(0);
    expect(genreTier("krimi", genre("mystery"))).toBe(1);
    expect(genreTier("crime", genre("mystery"))).toBe(1);
    expect(genreTier("fict", genre("science-fiction"))).toBe(2);
    expect(slugs("fict")).toEqual(["fiction", "science-fiction"]);
    expect(slugs("sci")).toEqual(["science-fiction", "science"]);
  });

  it("finds a whole genre word in a longer query, ignoring case and accents", () => {
    expect(slugs("dark FANTASY")).toEqual(["fantasy"]);
    expect(slugs("ein spannender Krimi")).toEqual(["mystery"]);
    expect(slugs("sachbücher")).toEqual(["non-fiction"]);
  });

  it("leaves out empty genres and unrelated text", () => {
    expect(slugs("poe")).toEqual([]);
    expect(slugs("hobbit")).toEqual([]);
    expect(slugs("der")).toEqual([]);
  });
});
