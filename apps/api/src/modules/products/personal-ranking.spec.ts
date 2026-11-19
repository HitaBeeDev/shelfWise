import {
  type Anchor,
  authorWeights,
  bayesianRating,
  chooseEdition,
  type Edition,
  INTEREST_BONUS,
  MAX_PER_AUTHOR,
  MIN_SIMILARITY,
  nextInSeries,
  ownedSeries,
  preferredLanguage,
  rankByAuthors,
  rankByInterests,
  rankByTaste,
  rankByViewed,
  type SimilarityRow,
} from "./personal-ranking.js";
import { tasteAnchors } from "./personal-shelves.service.js";

const edition = (id: string, over: Partial<Edition> = {}): Edition => ({
  id,
  workId: `w-${id}`,
  language: "en",
  stock: 5,
  ratingAvg: 4,
  ratingCount: 10,
  ...over,
});

const row = (
  id: string,
  anchorId: string,
  similarity: number,
  over: Partial<SimilarityRow> = {},
): SimilarityRow => ({
  ...edition(id),
  genreId: "g",
  genreParentId: null,
  anchorId,
  similarity,
  ...over,
});

const anchor = (id: string, weight = 1): Anchor => ({ id, title: `Title ${id}`, weight });

describe("bayesianRating", () => {
  it("pulls books with few ratings towards 3.5", () => {
    expect(bayesianRating({ ratingAvg: 5, ratingCount: 1 })).toBeCloseTo((3.5 * 5 + 5) / 6);
    expect(bayesianRating({ ratingAvg: 4.6, ratingCount: 80 })).toBeGreaterThan(
      bayesianRating({ ratingAvg: 5, ratingCount: 1 }),
    );
    expect(bayesianRating({ ratingAvg: 0, ratingCount: 0 })).toBe(3.5);
  });
});

describe("chooseEdition", () => {
  it("prefers in stock, then the reader's language, then the better rated", () => {
    const soldOutEn = edition("a", { stock: 0 });
    const de = edition("b", { language: "de" });
    const en = edition("c", { ratingAvg: 3 });
    expect(chooseEdition([soldOutEn, de, en], "en")).toBe(en);
    expect(chooseEdition([soldOutEn, de, en], "de")).toBe(de);
    expect(chooseEdition([soldOutEn], "en")).toBe(soldOutEn);
    expect(chooseEdition([de, edition("d", { language: "de", ratingAvg: 4.9 })], null)?.id).toBe(
      "d",
    );
    expect(chooseEdition([], "en")).toBeNull();
  });

  it("breaks full ties by id, so the answer is stable", () => {
    expect(chooseEdition([edition("z"), edition("y")], "en")?.id).toBe("y");
  });
});

describe("preferredLanguage", () => {
  it("is the most common language, the first seen on a tie, null for none", () => {
    expect(preferredLanguage(["de", "en", "de"])).toBe("de");
    expect(preferredLanguage(["en", "de"])).toBe("en");
    expect(preferredLanguage([])).toBeNull();
  });
});

describe("next in a series", () => {
  const works = [
    { workId: "hp1", seriesId: "hp", position: 1 },
    { workId: "hp3", seriesId: "hp", position: 3 },
    { workId: "hp4", seriesId: "hp", position: 4 },
    { workId: "tog1", seriesId: "tog", position: 1 },
    { workId: "tog2", seriesId: "tog", position: 2 },
  ];

  it("ownedSeries keeps the highest number per series, first seen first", () => {
    expect(
      ownedSeries([
        { seriesId: "tog", position: 1 },
        { seriesId: null, position: null },
        { seriesId: "hp", position: 1 },
        { seriesId: "tog", position: 2 },
      ]),
    ).toEqual([
      { seriesId: "tog", maxPosition: 2 },
      { seriesId: "hp", maxPosition: 1 },
    ]);
  });

  it("offers the first number the shop has after the highest owned, gaps allowed", () => {
    expect(nextInSeries([{ seriesId: "hp", maxPosition: 1 }], works, new Set())).toEqual([
      { workId: "hp3", seriesId: "hp", position: 3 },
    ]);
  });

  it("never goes back for a skipped book, and nothing after the last", () => {
    expect(nextInSeries([{ seriesId: "hp", maxPosition: 4 }], works, new Set())).toEqual([]);
  });

  it("skips excluded works and keeps the series order", () => {
    expect(
      nextInSeries(
        [
          { seriesId: "tog", maxPosition: 1 },
          { seriesId: "hp", maxPosition: 1 },
        ],
        works,
        new Set(["hp3"]),
      ).map((w) => w.workId),
    ).toEqual(["tog2", "hp4"]);
  });
});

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

describe("tasteAnchors", () => {
  const bought = (productId: string) => ({
    productId,
    workId: `w-${productId}`,
    title: productId,
    language: "en",
    authorIds: [],
    seriesId: null,
    seriesPosition: null,
  });
  const rated = (productId: string, rating: number) => ({
    productId,
    workId: `w-${productId}`,
    title: productId,
    authorIds: [],
    rating,
  });

  it("bought +1, a rating replaces it with stars − 3, zero dropped", () => {
    expect(
      tasteAnchors({
        bought: [bought("a"), bought("b"), bought("c")],
        rated: [rated("b", 5), rated("c", 3), rated("d", 1)],
      }).map((a) => [a.id, a.weight]),
    ).toEqual([
      ["a", 1],
      ["b", 2],
      ["d", -2],
    ]);
  });

  it("not interested is −1, unless bought or rated says otherwise", () => {
    const dismissed = (productId: string) => ({
      productId,
      workId: `w-${productId}`,
      title: productId,
    });
    expect(
      tasteAnchors({
        bought: [bought("a")],
        rated: [rated("b", 5)],
        dismissed: [dismissed("a"), dismissed("b"), dismissed("c")],
      }).map((a) => [a.id, a.weight]),
    ).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", -1],
    ]);
  });
});
