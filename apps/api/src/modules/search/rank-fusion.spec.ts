import { reciprocalRankFusion, RRF_K } from "./rank-fusion.js";

const ids = (...list: string[]) => list.map((id) => ({ id }));
const order = (lists: Parameters<typeof reciprocalRankFusion>[0], k?: number) =>
  reciprocalRankFusion(lists, k).map((h) => h.id);

describe("reciprocalRankFusion", () => {
  it("scores 1 / (k + rank) per list, with k = 60", () => {
    expect(RRF_K).toBe(60);
    const [a, b] = reciprocalRankFusion({ vector: ids("a", "b") });
    expect(a).toEqual({ id: "a", score: 1 / 61, ranks: { vector: 1 } });
    expect(b).toEqual({ id: "b", score: 1 / 62, ranks: { vector: 2 } });
  });

  it("sums a book's votes across lists and records its rank in each", () => {
    const [top] = reciprocalRankFusion({
      vector: ids("x", "a"),
      fullText: ids("a"),
      title: ids("y", "z", "a"),
    });
    expect(top).toEqual({
      id: "a",
      score: 1 / 62 + 1 / 61 + 1 / 63,
      ranks: { vector: 2, fullText: 1, title: 3 },
    });
  });

  it("puts a book found by several lists above one that tops a single list", () => {
    // "b" is only 2nd and 3rd, but in both lists; "a" and "c" are each 1st in one.
    expect(order({ vector: ids("a", "b"), fullText: ids("c", "x", "b") })[0]).toBe("b");
  });

  it("uses ranks only, so a list's raw scores can't swamp the others", () => {
    const vector = [
      { id: "a", distance: 0.0001 },
      { id: "b", distance: 0.9 },
    ];
    const fullText = [
      { id: "b", score: 1e9 },
      { id: "a", score: 0 },
    ];
    const [first, second] = reciprocalRankFusion({ vector, fullText });
    expect(first!.score).toBe(second!.score); // 1st + 2nd either way
  });

  it("breaks ties by the better single rank, then by id, so results are stable", () => {
    expect(order({ vector: ids("b", "a"), fullText: ids("a", "b") })).toEqual(["a", "b"]);
    expect(order({ vector: ids("z"), fullText: ids("m") })).toEqual(["m", "z"]);
  });

  it("counts a book once per list even if a list repeats it", () => {
    const [a, b] = reciprocalRankFusion({ vector: ids("a", "a", "b") });
    expect(a!.score).toBe(1 / 61);
    expect(b!.ranks).toEqual({ vector: 2 });
  });

  it("handles empty lists and no lists", () => {
    expect(reciprocalRankFusion({})).toEqual([]);
    expect(order({ vector: [], fullText: ids("a") })).toEqual(["a"]);
  });

  it("lets a smaller k reward the top of each list more", () => {
    const lists = { vector: ids("a", "b", "c"), fullText: ids("b", "c", "a") };
    // k=1: a = 1/2 + 1/4, b = 1/3 + 1/2 → b wins; k=60 also b, but by a far smaller margin.
    const [k1a, k1b] = [1 / 2 + 1 / 4, 1 / 3 + 1 / 2];
    const scores1 = Object.fromEntries(reciprocalRankFusion(lists, 1).map((h) => [h.id, h.score]));
    expect(scores1.a).toBeCloseTo(k1a, 12);
    expect(scores1.b).toBeCloseTo(k1b, 12);
    expect(() => reciprocalRankFusion(lists, 0)).toThrow("k must be positive");
  });

  it("is pure: same input, same output, inputs untouched", () => {
    const lists = { vector: ids("a", "b"), fullText: ids("b") };
    const copy = structuredClone(lists);
    expect(reciprocalRankFusion(lists)).toEqual(reciprocalRankFusion(lists));
    expect(lists).toEqual(copy);
  });
});
