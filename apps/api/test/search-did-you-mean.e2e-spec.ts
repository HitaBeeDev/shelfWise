import { setup } from "./search-did-you-mean.fixture.js";

describe("did you mean (e2e) · spelling suggestions", () => {
  const { search, TYPO, WORD, key, ids } = setup();

  it("suggests the corrected query and the genre its books are in", async () => {
    const result = await search(TYPO);
    expect(result.items).toEqual([]);
    expect(result.fallback?.didYouMean).toBe(WORD);
    expect(result.fallback?.relatedGenres.map((g) => g.slug)).toContain(key);
    // And the suggestion really finds them, first.
    const fixed = await search(WORD);
    expect(
      fixed.items
        .slice(0, 2)
        .map((i) => i.id)
        .sort(),
    ).toEqual([...ids].sort());
  });

  it("keeps the rest of the query and offers nothing when the fix still finds nothing", async () => {
    // Under 1 euro: the corrected search is empty too, so no suggestion.
    const result = await search(`${TYPO} under 1 euro`);
    expect(result.items).toEqual([]);
    expect(result.fallback?.didYouMean).toBeNull();
  });

  it("offers neither for nonsense", async () => {
    const result = await search("xqzwv blorftqk");
    expect(result.fallback?.didYouMean).toBeNull();
    expect(result.fallback?.relatedGenres).toEqual([]);
  });
});
