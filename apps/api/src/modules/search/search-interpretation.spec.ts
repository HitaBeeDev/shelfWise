import { searchResponseSchema } from "@shelfwise/shared";

import { searchHarness } from "./search.fixture.js";
import { id, row } from "./search-catalog.fixture.js";

describe("SearchService: interpretation", () => {
  const { search, books, state, prisma, queryVectors, vectors, keywords } = searchHarness();

  it("returns ranked books and the interpretation, in the contract's shape", async () => {
    const response = await search("a cozy Krimi unter 15 Euro auf Deutsch");
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
    // #2 is in both lists, so fusion puts it first.
    expect(response.items.map((i) => i.id)).toEqual([id(2), id(1)]);
    expect(response.interpreted.chips).toEqual([
      { constraint: "price", label: "Under €15" },
      { constraint: "language", label: "In German" },
      { constraint: "genre", label: "Mystery" },
    ]);
    expect(response.interpreted.parsed).toMatchObject({
      hard: { priceMaxCents: 1499, language: "de", genre: "mystery" },
      semanticText: "cozy",
    });
    expect(response.items[0]!.matchReasons).toEqual([
      "matches your words",
      "under €15",
      "in german",
      "mystery",
    ]);
    expect(response.fallback).toBeNull();
    // Both halves searched the same text and the same hard filters.
    expect(keywords.search).toHaveBeenCalledWith("cozy", response.interpreted.parsed.hard, {
      authorId: null,
      excludeWorkIds: [],
    });
  });

  it("resolves 'by X' and 'like X' into chips, the filter context and the interpretation", async () => {
    prisma.$queryRaw.mockResolvedValue([
      { id: id(50), slug: "haruki-murakami", name: "Haruki Murakami" },
    ]);
    const likeBook = {
      id: id(60),
      slug: "hobbit",
      title: "The Hobbit",
      authorNames: "Tolkien",
      workId: id(61),
    };
    queryVectors.build.mockResolvedValue({ vector: [1, 0], likeBook, excludeWorkIds: [id(61)] });
    // The guard checks the author: these books are by the resolved author.
    state.rows = books.map((e) => row(e, { authors: [{ authorId: id(50) }] }));
    const response = await search("like Hobit by Murakmi");
    expect(response.interpreted.author).toEqual({
      id: id(50),
      slug: "haruki-murakami",
      name: "Haruki Murakami",
    });
    expect(response.interpreted.likeBook).toEqual({
      id: id(60),
      slug: "hobbit",
      title: "The Hobbit",
      authorNames: "Tolkien",
    });
    expect(response.interpreted.chips).toEqual([
      { constraint: "like", label: "Like: The Hobbit" },
      { constraint: "author", label: "By Haruki Murakami" },
    ]);
    expect(response.interpreted.parsed).toMatchObject({
      hard: { author: "haruki-murakami" },
      likeTitle: "The Hobbit",
    });
    expect(vectors.search).toHaveBeenCalledWith(
      [1, 0],
      {},
      { authorId: id(50), excludeWorkIds: [id(61)] },
    );
    expect(response.items[0]!.matchReasons[0]).toBe("similar to The Hobbit");
  });
  it("drops the chips the user removed", async () => {
    const response = await search("Krimi unter 15 Euro auf Deutsch", { ignore: "price" });
    expect(response.interpreted.chips.map((c) => c.constraint)).toEqual(["language", "genre"]);
    expect(response.interpreted.parsed.hard.priceMaxCents).toBeUndefined();
  });
});
