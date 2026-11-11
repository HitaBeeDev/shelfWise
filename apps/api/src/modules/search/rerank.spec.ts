import type { Edition, WorkResult } from "./group-by-work.js";
import { SHORT_PAGES } from "./parse-query.js";
import { RERANK, rerank } from "./rerank.js";

const STEP = 1 / 61 - 1 / 62; // one rank step at the top of one list

function result(id: string, score: number, edition: Partial<Edition> = {}): WorkResult {
  return {
    edition: {
      id,
      workId: `w-${id}`,
      slug: id,
      format: "PAPERBACK",
      priceCents: 1000,
      stock: 10,
      pages: 300,
      ratingAvg: 0,
      ratingCount: 0,
      ...edition,
    },
    score,
    ranks: {},
    alsoAvailableIn: [],
  };
}
const none = { preferShort: false, preferHardcover: false };
const ids = (r: { edition: { id: string } }[]) => r.map((x) => x.edition.id);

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
