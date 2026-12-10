import { SHORT_PAGES } from "./query-parse/reading-facets.js";
import { ids, none, result, STEP } from "./rerank.fixture.js";
import { RERANK, rerank } from "./rerank.js";

describe("rerank boosts", () => {
  it("boosts short books only when the query asked for short", () => {
    const books = [
      result("long", 0.02),
      result("short", 0.02 - 5 * STEP, { pages: SHORT_PAGES - 1 }),
    ];
    expect(ids(rerank(books, none))).toEqual(["long", "short"]);
    const reranked = rerank(books, { ...none, preferShort: true });
    expect(ids(reranked)).toEqual(["short", "long"]);
    expect(reranked[0]!.boosts.preferShort).toBe(RERANK.preferShort);
    expect(
      rerank([result("edge", 0.02, { pages: SHORT_PAGES })], { ...none, preferShort: true })[0]!
        .boosts.preferShort,
    ).toBeUndefined();
  });

  it("boosts hardcovers only for gift queries", () => {
    const books = [result("pb", 0.02), result("hc", 0.02 - 3 * STEP, { format: "HARDCOVER" })];
    expect(ids(rerank(books, none))).toEqual(["pb", "hc"]);
    expect(ids(rerank(books, { ...none, preferHardcover: true }))).toEqual(["hc", "pb"]);
  });

  it("keeps the fused order for equal scores, and adds boosts to the fused score", () => {
    const [a, b] = rerank([result("a", 0.02), result("b", 0.02)], none);
    expect(ids([a!, b!])).toEqual(["a", "b"]);
    expect(a!.finalScore).toBe(0.02 + RERANK.stockDepth);
  });

  it("takes other weights, e.g. for the eval", () => {
    const books = [result("a", 0.02), result("b", 0.02, { pages: 100 })];
    const noShort = { ...RERANK, preferShort: 0 };
    expect(rerank(books, { ...none, preferShort: true }, noShort)[0]!.edition.id).toBe("a");
  });
});
