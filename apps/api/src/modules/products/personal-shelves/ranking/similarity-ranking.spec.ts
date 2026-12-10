import { anchor, row } from "./ranking.fixture.js";
import { MIN_SIMILARITY, rankByViewed } from "./similarity-ranking.js";

describe("rankByViewed", () => {
  it("scores each work by its best recency-weighted match, above the floor only", () => {
    const anchors = [anchor("v1", 1), anchor("v2", 0.85)];
    const ranked = rankByViewed(
      [
        row("a", "v1", 0.6),
        row("a", "v2", 0.9), // 0.765 beats 0.6: credited to v2
        row("b", "v1", 0.7),
        row("c", "v1", MIN_SIMILARITY - 0.01),
        row("d", "unknown", 0.99),
      ],
      anchors,
      "en",
      10,
    );
    expect(ranked.map((r) => [r.edition.id, r.anchor?.id])).toEqual([
      ["a", "v2"],
      ["b", "v1"],
    ]);
    expect(ranked[0]!.score).toBeCloseTo(0.765);
  });

  it("shows a work as its edition in the reader's language", () => {
    const ranked = rankByViewed(
      [row("en", "v", 0.8, { workId: "w" }), row("de", "v", 0.8, { workId: "w", language: "de" })],
      [anchor("v")],
      "de",
      10,
    );
    expect(ranked.map((r) => r.edition.id)).toEqual(["de"]);
  });
});
