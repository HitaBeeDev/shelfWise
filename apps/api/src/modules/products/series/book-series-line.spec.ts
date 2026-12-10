import { bookSeriesInfo, type BookSeriesWork } from "./book-series-line.js";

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
