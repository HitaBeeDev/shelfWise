import { fullTextHits } from "../src/modules/search/keyword/full-text-hits.js";
import { publisherHits } from "../src/modules/search/keyword/publisher-hits.js";
import { seriesHits } from "../src/modules/search/keyword/series-hits.js";
import { setup } from "./keyword-search.fixture.js";

describe("keyword search (database) · publisher and series", () => {
  const fixture = setup();
  const { word, ids, seriesName } = fixture;

  it("★ finds a publisher's books by name, typos allowed, within the hard filters", async () => {
    const name = word("Quill");
    expect((await publisherHits(fixture.prisma, name, {})).map((h) => h.id)).toEqual([
      ids.fromQuill,
    ]);
    expect((await publisherHits(fixture.prisma, `${name} Verlag`, {})).map((h) => h.id)).toEqual([
      ids.fromQuill,
    ]);
    // one typo in a name of 8+ letters: drop the second letter
    const typo = name[0] + name.slice(2);
    expect((await publisherHits(fixture.prisma, typo, {})).map((h) => h.id)).toEqual([
      ids.fromQuill,
    ]);
    expect(await publisherHits(fixture.prisma, name, { priceMaxCents: 500 })).toEqual([]);
  });

  it("has the publisher in the tsvector, below title and author", async () => {
    const hits = await fullTextHits(fixture.prisma, word("Quill"), {});
    expect(hits.map((h) => h.id)).toEqual([ids.fromQuill]);
  });

  it("★ finds a series' books in series order, by name, a typo, or inside a longer query", async () => {
    const order = (hits: { id: string }[]) => hits.map((h) => h.id);
    const book1 = [ids.keeperEn, ids.keeperDe].sort();
    const byName = order(await seriesHits(fixture.prisma, seriesName, {}));
    expect(byName.slice(0, 2).sort()).toEqual(book1);
    expect(byName.slice(2)).toEqual([ids.inTitle]);
    const lumen = word("Lumen");
    const typo = `${lumen.slice(0, 2)}${lumen.slice(3)} saga`; // a letter missing
    expect(order(await seriesHits(fixture.prisma, typo, {}))).toHaveLength(3);
    expect(
      order(await seriesHits(fixture.prisma, `gifts for fans of ${lumen} saga`, {})),
    ).toHaveLength(3);
    // within the hard filters
    expect(order(await seriesHits(fixture.prisma, seriesName, { language: "de" }))).toEqual([
      ids.keeperDe,
    ]);
    expect(await seriesHits(fixture.prisma, word("unrelated"), {})).toEqual([]);
  });
});
