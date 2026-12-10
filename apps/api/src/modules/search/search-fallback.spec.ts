import { searchResponseSchema } from "@shelfwise/shared";

import { searchHarness } from "./search.fixture.js";
import { id, vocabularyOf } from "./search-catalog.fixture.js";

describe("SearchFallback", () => {
  const { search, books, store, vectors, keywords, popular, spelling } = searchHarness();

  it("falls back to popular books in budget when nothing matches", async () => {
    vectors.search.mockResolvedValue([]);
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: true,
      relaxed: ["genre"],
      productIds: [id(3)],
    });
    const response = await search("romance unter 8 Euro");
    expect(response.items).toEqual([]);
    expect(response.fallback?.relaxedSoftPreferences).toBe(true);
    expect(response.fallback?.suggestions.map((s) => s.id)).toEqual([id(3)]);
    expect(popular.zeroResultFallback.mock.calls[0]![0]).toMatchObject({ priceMaxCents: 799 });
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
  });

  it("★ offers a spelling fix only when the fixed query finds books", async () => {
    spelling.vocabulary.mockResolvedValue(vocabularyOf("sapiens", "history"));
    // Nothing for the typo; the corrected words hit book 2 by full text.
    keywords.search.mockImplementation((text: string) =>
      Promise.resolve({
        fullText: text.includes("sapiens") ? [{ id: id(2), score: 0.2 }] : [],
        title: [],
        author: [],
      }),
    );
    vectors.search.mockResolvedValue([{ id: id(1), distance: 0.9 }]);
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: false,
      relaxed: [],
      productIds: [],
    });
    const response = await search("sapins history");
    expect(response.items).toEqual([]);
    expect(response.fallback?.didYouMean).toBe("sapiens history");
    // The corrected search's book is a mystery; the far vector hits add nothing.
    expect(response.fallback?.relatedGenres.map((g) => g.slug)).toEqual(["mystery"]);
    expect(() => searchResponseSchema.parse(response)).not.toThrow();

    // A fix that finds nothing isn't offered.
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    store.clear();
    expect((await search("sapins histroy")).fallback?.didYouMean).toBeNull();
  });

  it("links the genre the query asked for, never an empty genre", async () => {
    vectors.search.mockResolvedValue([]);
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: true,
      relaxed: ["genre"],
      productIds: [],
    });
    const response = await search("Krimi unter 1 Euro");
    expect(response.fallback?.relatedGenres.map((g) => g.slug)).toEqual(["mystery"]);
    expect(response.fallback?.didYouMean).toBeNull();
  });

  it("★ shows the zero-result state when only far vector hits remain (nonsense)", async () => {
    vectors.search.mockResolvedValue(
      books.map((b, i) => ({ id: b.id, distance: 0.84 + i * 0.01 })),
    );
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: false,
      relaxed: [],
      productIds: [id(3)],
    });
    const response = await search("xqzw nonexistent blorft");
    expect(response.items).toEqual([]);
    expect(response.pageInfo.totalItems).toBe(0);
    // Far nearest books: no made-up genres.
    expect(response.fallback?.relatedGenres).toEqual([]);
    expect(response.fallback?.suggestions.map((s) => s.id)).toEqual([id(3)]);
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
  });
});
