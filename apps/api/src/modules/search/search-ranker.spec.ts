import { searchHarness } from "./search.fixture.js";
import { id, row } from "./search-catalog.fixture.js";

describe("SearchRanker", () => {
  const { search, books, state, queryVectors, vectors, keywords, popular } = searchHarness();

  it("gives X's author's other books a vote of their own for 'like X'", async () => {
    const likeBook = {
      id: id(60),
      slug: "achilles",
      title: "The Song of Achilles",
      authorNames: "Madeline Miller",
      workId: id(61),
      authorId: id(70),
    };
    queryVectors.build.mockResolvedValue({ vector: [1, 0], likeBook, excludeWorkIds: [id(61)] });
    // The vector half ranks book 1 first; only the author list has book 2 (Circe).
    vectors.search.mockImplementation((_v, _hard, ctx: { authorId?: string }) =>
      Promise.resolve(ctx.authorId ? [{ id: id(2) }] : [{ id: id(1) }, { id: id(2) }]),
    );
    const response = await search("books like The Song of Achilles");
    expect(vectors.search).toHaveBeenCalledWith(
      [1, 0],
      {},
      { authorId: id(70), excludeWorkIds: [id(61)] },
      10,
    );
    expect(response.items.map((i) => i.id)).toEqual([id(2), id(1)]);
  });

  it("ranks a filters-only query by popularity, without embedding anything", async () => {
    queryVectors.build.mockResolvedValue({ vector: null, likeBook: null, excludeWorkIds: [] });
    popular.popular.mockResolvedValue([id(3), id(1)]);
    const response = await search("Krimi unter 12 Euro");
    expect(vectors.search).not.toHaveBeenCalled();
    expect(keywords.search).not.toHaveBeenCalled();
    expect(response.items.map((i) => i.id)).toEqual([id(3), id(1)]);
  });

  it("drops any result that breaks a hard constraint, as a last guard", async () => {
    state.rows = books.map((e) => (e.id === id(2) ? row(e, { priceCents: 1600 }) : row(e)));
    const response = await search("Krimi unter 15 Euro");
    expect(response.items.map((i) => i.id)).toEqual([id(1)]);
    expect(response.pageInfo.totalItems).toBe(1);
  });

  it("paginates the grouped results", async () => {
    vectors.search.mockResolvedValue(books.map((b, i) => ({ id: b.id, distance: 0.3 + i * 0.05 })));
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    const page2 = await search("winter", { page: "2", limit: "2" });
    expect(page2.items.map((i) => i.id)).toEqual([id(3)]);
    expect(page2.pageInfo).toEqual({ page: 2, limit: 2, totalItems: 3, totalPages: 2 });
  });

  it("keeps far vector hits when a keyword match backs the query up", async () => {
    vectors.search.mockResolvedValue([{ id: id(1), distance: 0.9 }]);
    keywords.search.mockResolvedValue({
      fullText: [{ id: id(2), score: 0.1 }],
      title: [],
      author: [],
    });
    const response = await search("winter");
    expect(response.items.map((i) => i.id).sort()).toEqual([id(1), id(2)].sort());
  });
});
