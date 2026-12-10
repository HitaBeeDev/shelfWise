import { anchor, edition, row } from "./ranking.fixture.js";
import { INTEREST_BONUS, rankByInterests, rankByTaste } from "./taste-ranking.js";

describe("rankByTaste", () => {
  it("averages over liked books, dislikes pull down, and needs a strong link or an interest", () => {
    const anchors = [anchor("liked", 2), anchor("hated", -2)];
    const ranked = rankByTaste(
      [
        row("near-liked", "liked", 0.7),
        row("near-liked", "hated", 0.2),
        row("near-hated", "liked", 0.5),
        row("near-hated", "hated", 0.9),
        row("weak", "liked", 0.3),
        row("weak", "hated", 0.1),
        row("weak-in-genre", "liked", 0.35, { genreParentId: "fantasy" }),
        row("weak-in-genre", "hated", 0.1, { genreParentId: "fantasy" }),
      ],
      anchors,
      new Set(["fantasy"]),
      "en",
      10,
    );
    expect(ranked.map((r) => r.edition.id)).toEqual(["weak-in-genre", "near-liked", "near-hated"]);
    const [inGenre, liked, hated] = ranked;
    expect(liked!.score).toBeCloseTo((2 * 0.7 - 2 * 0.2) / 4);
    expect(hated!.score).toBeCloseTo((2 * 0.5 - 2 * 0.9) / 4);
    expect(inGenre!.score).toBeCloseTo((2 * 0.35 - 2 * 0.1) / 4 + INTEREST_BONUS);
    expect(inGenre!.anchor).toBeNull();
    expect(inGenre!.interestGenreId).toBe("fantasy");
    expect(liked!.anchor?.id).toBe("liked");
  });

  it("counts a work once per liked book, however many editions it has", () => {
    const ranked = rankByTaste(
      [
        row("en", "liked", 0.6, { workId: "w" }),
        row("de", "liked", 0.7, { workId: "w", language: "de" }),
      ],
      [anchor("liked", 1)],
      new Set(),
      "en",
      10,
    );
    expect(ranked).toHaveLength(1);
    expect(ranked[0]!.score).toBeCloseTo(0.7);
    expect(ranked[0]!.edition.id).toBe("en");
  });

  it("is empty without anchors", () => {
    expect(rankByTaste([row("a", "x", 0.9)], [], new Set(), null, 10)).toEqual([]);
  });
});

describe("rankByInterests", () => {
  it("only the chosen genres (or their sub-genres), best rated first", () => {
    const books = [
      {
        ...edition("a", { ratingAvg: 4.9, ratingCount: 50 }),
        genreId: "crime",
        genreParentId: "fiction",
      },
      {
        ...edition("b", { ratingAvg: 4.2, ratingCount: 50 }),
        genreId: "poetry",
        genreParentId: null,
      },
      {
        ...edition("c", { ratingAvg: 5, ratingCount: 50 }),
        genreId: "cooking",
        genreParentId: null,
      },
    ];
    const ranked = rankByInterests(books, new Set(["fiction", "poetry"]), "en", 10);
    expect(ranked.map((r) => [r.edition.id, r.interestGenreId])).toEqual([
      ["a", "fiction"],
      ["b", "poetry"],
    ]);
  });
});
