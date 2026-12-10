import { ids, none, result, STEP } from "./rerank.fixture.js";
import { RERANK, rerank } from "./rerank.js";

describe("rerank", () => {
  it("keeps every weight in one config object", () => {
    expect(Object.keys(RERANK).sort()).toEqual([
      "preferHardcover",
      "preferShort",
      "rating",
      "ratingConfidenceAt",
      "stockDepth",
      "stockDepthFullAt",
    ]);
  });

  it("lifts a well-rated book over a slightly better match, but not over a clearly better one", () => {
    const loved = { ratingAvg: 5, ratingCount: 50 };
    expect(ids(rerank([result("a", 0.03), result("b", 0.03 - 2 * STEP, loved)], none))).toEqual([
      "b",
      "a",
    ]);
    expect(ids(rerank([result("a", 0.03), result("b", 0.02, loved)], none))).toEqual(["a", "b"]);
  });

  it("scales rating by confidence: unrated is neutral, one review counts little, low ratings sink", () => {
    const reranked = rerank(
      [
        result("unrated", 0.02),
        result("one", 0.02, { ratingAvg: 5, ratingCount: 1 }),
        result("many", 0.02, { ratingAvg: 5, ratingCount: 40 }),
        result("poor", 0.02, { ratingAvg: 1, ratingCount: 40 }),
      ],
      none,
    );
    const byId = (id: string) => reranked.find((r) => r.edition.id === id)!;
    const [unrated, oneReview, many, poor] = ["unrated", "one", "many", "poor"].map(byId);
    expect(ids(reranked)).toEqual(["many", "one", "unrated", "poor"]);
    expect(unrated!.boosts.rating).toBeUndefined();
    expect(oneReview!.boosts.rating).toBeCloseTo(RERANK.rating / RERANK.ratingConfidenceAt, 12);
    expect(many!.boosts.rating).toBe(RERANK.rating);
    expect(poor!.boosts.rating).toBe(-RERANK.rating);
  });

  it("ranks a full shelf a little above the last copy", () => {
    const [first, second] = rerank(
      [result("last", 0.02, { stock: 1 }), result("full", 0.02, { stock: 30 })],
      none,
    );
    expect(first!.edition.id).toBe("full");
    expect(first!.boosts.stockDepth).toBe(RERANK.stockDepth);
    expect(second!.boosts.stockDepth).toBeCloseTo(RERANK.stockDepth / 10, 12);
  });
});
