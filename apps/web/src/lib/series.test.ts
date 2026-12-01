import type { ProductSummary, SeriesVolume } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import {
  formatVolumeNumbers,
  ordinal,
  pickVolumeEditions,
  seriesLanguages,
  seriesPlace,
  seriesProgress,
  volumesInOrder,
} from "./series";

const book = (id: string, language: "en" | "de", stock = 1) =>
  ({ id, language, stock, priceCents: 1000 }) as ProductSummary;
const volume = (
  position: number,
  books: ProductSummary[],
  readingPosition: number | null = null,
): SeriesVolume => ({
  workId: `w${position}`,
  title: `V${position}`,
  position,
  readingPosition,
  books,
});

describe("series helpers", () => {
  it("writes volume numbers as ranges", () => {
    expect(formatVolumeNumbers([])).toBe("");
    expect(formatVolumeNumbers([2])).toBe("2");
    expect(formatVolumeNumbers([3, 1, 2])).toBe("1–3");
    expect(formatVolumeNumbers([1, 2, 3, 5])).toBe("1–3 and 5");
    expect(formatVolumeNumbers([1, 3, 6, 7])).toBe("1, 3 and 6–7");
  });

  it("orders by the story when asked, by publication otherwise", () => {
    const vols = [volume(1, [], 2), volume(6, [], 1)];
    expect(volumesInOrder(vols, "reading").map((v) => v.position)).toEqual([6, 1]);
    expect(volumesInOrder(vols, "publication").map((v) => v.position)).toEqual([1, 6]);
  });

  it("★ picks one in-stock edition per volume in the language, skipping owned ones", () => {
    const vols = [
      volume(1, [book("1de", "de"), book("1en", "en")]),
      volume(2, [book("2de-sold-out", "de", 0), book("2en", "en")]),
      volume(3, [book("3de", "de")]),
    ];
    expect(pickVolumeEditions(vols, "de", new Set())).toEqual({
      picks: [vols[0]!.books[0], vols[2]!.books[0]],
      unavailable: [2],
      owned: [],
    });
    expect(pickVolumeEditions(vols, "en", new Set([1]))).toEqual({
      picks: [vols[1]!.books[1]],
      unavailable: [3],
      owned: [1],
    });
    expect(seriesLanguages(vols)).toEqual(["de", "en"]);
  });
});

describe("book page series line", () => {
  it("says what the book is in its series", () => {
    expect(seriesPlace({ kind: "volume", position: 3, covers: [] })).toBe("Volume 3");
    expect(seriesPlace({ kind: "boxSet", position: null, covers: [1, 2, 3] })).toBe(
      "Volumes 1–3 in one box",
    );
    expect(seriesPlace({ kind: "companion", position: null, covers: [] })).toBe("Companion book");
    expect([1, 2, 3, 4, 11, 22].map((n) => ordinal(n))).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "22nd",
    ]);
  });
});

describe("seriesProgress", () => {
  const volumes = [
    { position: 1, title: "One", slug: "one" },
    { position: 2, title: "Two", slug: "two" },
    { position: 4, title: "Four", slug: null },
    { position: 5, title: "Five", slug: "five" },
  ];

  it("says nothing to someone who owns none", () => {
    expect(seriesProgress(volumes, [3], new Set())).toBeNull();
  });

  it("counts owned of the highest number, and suggests the first gap the shop sells", () => {
    expect(seriesProgress(volumes, [3], new Set([1]))).toEqual({
      owned: 1,
      total: 5,
      next: volumes[1],
    });
    // 3 is missing from the shop and 4 has no edition: 5 is next.
    expect(seriesProgress(volumes, [3], new Set([1, 2]))?.next).toEqual(volumes[3]);
  });

  it("has no next once everything sold is owned", () => {
    expect(seriesProgress(volumes, [3], new Set([1, 2, 5]))).toMatchObject({
      owned: 3,
      next: null,
    });
  });
});
