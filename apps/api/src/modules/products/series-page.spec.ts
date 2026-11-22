import type { ProductSummary } from "@shelfwise/shared";

import {
  bookSeriesInfo,
  type BookSeriesWork,
  buildSeriesPage,
  ownedPositions,
  type SeriesWorkRow,
} from "./series-page.js";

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

const sw = (workId: string, over: Partial<BookSeriesWork> = {}): BookSeriesWork => ({
  workId,
  title: workId,
  position: null,
  readingPosition: null,
  covers: [],
  editions: [{ slug: `${workId}-en`, language: "en", stock: 1 }],
  ...over,
});
const hg = { slug: "hg", name: "The Hunger Games" };
// Published 1, 2, 3, 4, 5; read 3, 4, 5, 1, 2. Volume 2 not in the shop.
const hgWorks = [
  sw("hg1", { position: 1, readingPosition: 3 }),
  sw("hg2", { position: 2, readingPosition: 4, editions: [] }),
  sw("hg3", { position: 3, readingPosition: 5 }),
  sw("ballad", {
    position: 4,
    readingPosition: 1,
    editions: [
      { slug: "ballad-en-sold-out", language: "en", stock: 0 },
      { slug: "ballad-de", language: "de", stock: 2 },
      { slug: "ballad-en", language: "en", stock: 3 },
    ],
  }),
  sw("sunrise", { position: 5, readingPosition: 2 }),
  sw("box", { covers: [3, 1, 2] }),
  sw("guide"),
];

describe("book page series line", () => {
  it("★ names the volumes before and after, by publication and by reading order", () => {
    const info = bookSeriesInfo(hg, "hg1", "en", hgWorks)!;
    expect(info).toMatchObject({
      kind: "volume",
      position: 1,
      readingPosition: 3,
      volumeCount: 4, // volume 2 isn't carried
      previous: null,
      next: { position: 3, slug: "hg3-en" }, // skips the missing 2
      readBefore: { position: 5, slug: "sunrise-en" },
      readAfter: { position: 3 },
    });
  });

  it("links a neighbour in the reader's language, in stock first", () => {
    expect(bookSeriesInfo(hg, "sunrise", "en", hgWorks)!.readBefore?.slug).toBe("ballad-en");
    expect(bookSeriesInfo(hg, "sunrise", "de", hgWorks)!.readBefore?.slug).toBe("ballad-de");
    expect(bookSeriesInfo(hg, "ballad", "en", hgWorks)!.readBefore).toBeNull(); // read first
  });

  it("gives a box set the volumes either side, and a companion none", () => {
    expect(bookSeriesInfo(hg, "box", "en", hgWorks)).toMatchObject({
      kind: "boxSet",
      covers: [1, 2, 3],
      previous: null,
      next: { position: 4 },
      readBefore: null,
    });
    expect(bookSeriesInfo(hg, "guide", "en", hgWorks)).toMatchObject({
      kind: "companion",
      previous: null,
      next: null,
    });
  });

  it("has no reading places when the story reads in publication order", () => {
    const works = [sw("a", { position: 1 }), sw("b", { position: 2, readingPosition: 2 })];
    expect(bookSeriesInfo({ slug: "s", name: "S" }, "b", "en", works)).toMatchObject({
      readingPosition: null,
      readBefore: null,
      previous: { position: 1 },
    });
    expect(bookSeriesInfo({ slug: "s", name: "S" }, "missing", "en", works)).toBeNull();
  });
});
