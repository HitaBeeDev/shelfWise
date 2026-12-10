import type { ProductSummary } from "@shelfwise/shared";

import { buildSeriesPage, ownedPositions, type SeriesWorkRow } from "./series-page.js";

const book = (id: string, over: Partial<ProductSummary> = {}) =>
  ({ id, stock: 1, format: "PAPERBACK", language: "en", ...over }) as ProductSummary;
const work = (workId: string, over: Partial<SeriesWorkRow> = {}): SeriesWorkRow => ({
  workId,
  title: workId,
  position: null,
  readingPosition: null,
  covers: [],
  books: [book(`${workId}-pb`)],
  ...over,
});

describe("series page", () => {
  it("lists carried volumes by number, the numbers it lacks, box sets and companions", () => {
    const page = buildSeriesPage({ slug: "hg", name: "HG" }, [
      work("mockingjay", { position: 3 }),
      work("hunger-games", { position: 1 }),
      work("catching-fire", { position: 2, books: [] }), // no edition in the shop
      work("box", { covers: [3, 1, 2] }),
      work("guide"),
    ]);
    expect(page.volumes.map((v) => v.position)).toEqual([1, 3]);
    expect(page.missing).toEqual([2]);
    expect(page.boxSets).toEqual([expect.objectContaining({ workId: "box", covers: [1, 2, 3] })]);
    expect(page.companions.map((c) => c.workId)).toEqual(["guide"]);
    expect(page.hasReadingOrder).toBe(false);
    expect(page.volumes[0]!.readingPosition).toBeNull();
  });

  it("keeps the reading places only when the story's order differs", () => {
    const page = buildSeriesPage({ slug: "narnia", name: "Narnia" }, [
      work("lion", { position: 1, readingPosition: 2 }),
      work("nephew", { position: 6, readingPosition: 1 }),
    ]);
    expect(page.hasReadingOrder).toBe(true);
    expect(page.volumes.map((v) => [v.position, v.readingPosition])).toEqual([
      [1, 2],
      [6, 1],
    ]);
    expect(page.missing).toEqual([2, 3, 4, 5]);
    const same = buildSeriesPage({ slug: "s", name: "S" }, [
      work("a", { position: 1, readingPosition: 1 }),
    ]);
    expect(same.hasReadingOrder).toBe(false);
  });

  it("puts in-stock paperbacks first among a volume's editions", () => {
    const page = buildSeriesPage({ slug: "s", name: "S" }, [
      work("a", {
        position: 1,
        books: [
          book("sold-out-pb", { stock: 0 }),
          book("hc", { format: "HARDCOVER" }),
          book("pb-de", { language: "de" }),
          book("pb-en"),
        ],
      }),
    ]);
    expect(page.volumes[0]!.books.map((b) => b.id)).toEqual([
      "pb-de",
      "pb-en",
      "hc",
      "sold-out-pb",
    ]);
  });

  it("counts a bought box set as the volumes it holds", () => {
    expect(
      ownedPositions([
        { position: 5, covers: [] },
        { position: null, covers: [1, 2, 3] },
      ]),
    ).toEqual([1, 2, 3, 5]);
    expect(ownedPositions([{ position: null, covers: [] }])).toEqual([]); // a companion book
  });
});
