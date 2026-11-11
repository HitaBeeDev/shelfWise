import { mean, ndcgAtK, recallAtK, reciprocalRank } from "./eval-metrics.js";

describe("search eval metrics", () => {
  const relevant = { a: 2, b: 1, c: 1 };

  it("recall@k: share of relevant items in the top k", () => {
    expect(recallAtK(["a", "x", "b"], relevant)).toBeCloseTo(2 / 3, 12);
    expect(recallAtK(["x", "y"], relevant)).toBe(0);
    expect(recallAtK(["x", "a"], relevant, 1)).toBe(0); // a is at rank 2
    expect(recallAtK(["a"], {})).toBeNull(); // nothing reachable: not counted
  });

  it("reciprocal rank: 1 / rank of the first relevant item within k", () => {
    expect(reciprocalRank(["a", "b"], relevant)).toBe(1);
    expect(reciprocalRank(["x", "y", "b"], relevant)).toBeCloseTo(1 / 3, 12);
    expect(reciprocalRank(["x"], relevant)).toBe(0);
    expect(reciprocalRank([..."xxxxxxxxxx", "a"], relevant)).toBe(0); // rank 11 > k
  });

  it("nDCG@k: 1 for the ideal order, less when a better item ranks lower", () => {
    expect(ndcgAtK(["a", "b", "c"], relevant)).toBeCloseTo(1, 12);
    expect(ndcgAtK(["a", "c", "b"], relevant)).toBeCloseTo(1, 12); // equal grades swapped
    // ideal = 3/1 + 1/log2(3) + 1/2; actual (b, c, a) = 1/1 + 1/log2(3) + 3/2
    const ideal = 3 + 1 / Math.log2(3) + 0.5;
    const actual = 1 + 1 / Math.log2(3) + 1.5;
    expect(ndcgAtK(["b", "c", "a"], relevant)).toBeCloseTo(actual / ideal, 12);
    expect(ndcgAtK(["x"], relevant)).toBe(0);
    expect(ndcgAtK(["a"], {})).toBeNull();
  });

  it("mean ignores queries with nothing reachable", () => {
    expect(mean([1, null, 0.5])).toBe(0.75);
    expect(mean([null])).toBeNull();
  });
});
