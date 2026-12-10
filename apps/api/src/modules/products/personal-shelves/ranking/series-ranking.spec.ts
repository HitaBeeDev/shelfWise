import { nextInSeries, ownedSeries } from "./series-ranking.js";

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
