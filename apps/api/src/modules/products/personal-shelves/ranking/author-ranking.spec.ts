import { authorWeights, MAX_PER_AUTHOR, rankByAuthors } from "./author-ranking.js";
import { edition } from "./ranking.fixture.js";

describe("authors", () => {
  it("authorWeights: +1 per purchase, stars − 3 per rating, ≤ 0 dropped", () => {
    const w = authorWeights(
      [{ authorIds: ["king"] }, { authorIds: ["king", "straub"] }, { authorIds: ["maas"] }],
      [
        { authorIds: ["maas"], rating: 1 },
        { authorIds: ["weir"], rating: 5 },
        { authorIds: ["straub"], rating: 3 },
      ],
    );
    expect(Object.fromEntries(w)).toEqual({ king: 2, straub: 1, weir: 2 });
  });

  it("rankByAuthors: best author first, one edition per work, capped per author", () => {
    const books = Array.from({ length: MAX_PER_AUTHOR + 2 }, (_, i) => ({
      ...edition(`k${i}`, { ratingAvg: 5 - i * 0.1 }),
      authorIds: ["king"],
    }));
    const weir = { ...edition("w1"), authorIds: ["weir", "king"] };
    const weirDe = { ...edition("w1de", { workId: "w-w1", language: "de" }), authorIds: ["weir"] };
    const ranked = rankByAuthors(
      [...books, weir, weirDe],
      new Map([
        ["king", 1],
        ["weir", 3],
      ]),
      "en",
      10,
    );
    expect(ranked.map((r) => [r.edition.id, r.authorId])).toEqual([
      ["w1", "weir"],
      ["k0", "king"],
      ["k1", "king"],
      ["k2", "king"],
    ]);
  });
});
