import { searchHarness } from "./search.fixture.js";

describe("SearchService: cache", () => {
  const { search, cache, vectors, keywords, searchLog } = searchHarness();

  it("serves a repeat search from the cache, with a fresh searchId", async () => {
    const first = await search("Krimi unter 15 Euro auf Deutsch");
    vi.clearAllMocks();
    const second = await search("krimi  unter 15€ auf Deutsch"); // same meaning, other words
    expect(vectors.search).not.toHaveBeenCalled();
    expect(keywords.search).not.toHaveBeenCalled();
    expect(second.items).toEqual(first.items);
    expect(second.query).toBe("krimi  unter 15€ auf Deutsch"); // echoes this request
    expect(second.searchId).not.toBe(first.searchId);
    expect(cache.set).not.toHaveBeenCalled();
    // Logged like any search, under its own id, with the timing of this request.
    expect(searchLog.record).toHaveBeenCalledWith(second, expect.any(Number));
  });

  it("caches without the searchId and searches again for another page or filter", async () => {
    await search("Krimi unter 15 Euro");
    expect(cache.set.mock.calls[0]![1]).not.toHaveProperty("searchId");
    vi.clearAllMocks();
    await search("Krimi unter 15 Euro", { page: "2" });
    await search("Krimi unter 15 Euro", { ignore: "price" });
    expect(vectors.search).toHaveBeenCalledTimes(2);
  });
});
