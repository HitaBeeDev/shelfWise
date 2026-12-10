import { fullTextHits } from "../src/modules/search/keyword/full-text-hits.js";
import { otherTitleHits } from "../src/modules/search/keyword/other-title-hits.js";
import { titleHits } from "../src/modules/search/keyword/title-hits.js";
import { setup } from "./keyword-search.fixture.js";

describe("keyword search (database) · title and author", () => {
  const fixture = setup();
  const { word, ids, workA, orchard, original, translated } = fixture;

  it("ranks a title match above a description match, within the hard filters", async () => {
    // "cozy" also matches seed books; only this test's books are compared.
    const all = await fullTextHits(fixture.prisma, `cozy ${word("frost")}`, {
      priceMaxCents: 1000,
    });
    const mine = new Set(Object.values(ids));
    const hits = all.filter((h) => mine.has(h.id));
    expect(hits.map((h) => h.id)).toEqual([ids.inTitle, ids.inDescription]);
    expect(hits[0]!.score).toBeGreaterThan(hits[1]!.score);
  });

  it("finds a book by its author's name (author names are in the tsvector)", async () => {
    const hits = await fullTextHits(fixture.prisma, word("murak"), {});
    expect(hits.map((h) => h.id)).toEqual([ids.byAuthor]);
  });

  it("matches a prefix: the start of a word finds the whole word", async () => {
    const hits = await fullTextHits(fixture.prisma, word("frost").slice(0, -2), {
      priceMaxCents: 1000,
    });
    expect(hits.map((h) => h.id)).toContain(ids.inTitle);
  });

  it("finds a typo'd title by trigram, and leaves out the 'like X' work", async () => {
    const typo = `${word("frost")} Gardn`;
    expect((await titleHits(fixture.prisma, typo, {})).map((h) => h.id)).toContain(ids.inTitle);
    expect(
      (await titleHits(fixture.prisma, typo, {}, { excludeWorkIds: [workA] })).map((h) => h.id),
    ).not.toContain(ids.inTitle);
  });

  it("★ finds a translation by its work's original title", async () => {
    const hits = await otherTitleHits(fixture.prisma, orchard, {});
    expect(hits.originalTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    expect(hits.translatedTitle).toEqual([]);
    // the whole title typed: a second vote; one word of it: none
    expect(hits.wholeOtherTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    const partial = await otherTitleHits(fixture.prisma, word("orchard"), {});
    expect(partial.originalTitle.map((h) => h.id)).toEqual([ids.orchardDe]);
    expect(partial.wholeOtherTitle).toEqual([]);
  });

  it("★ uses another title only when no edition of the work matches by its own", async () => {
    // The English edition carries the original title itself: the German one isn't added
    expect((await otherTitleHits(fixture.prisma, original, {})).originalTitle).toEqual([]);
    // ... unless a filter leaves only the German edition
    const de = await otherTitleHits(fixture.prisma, original, { language: "de" });
    expect(de.originalTitle.map((h) => h.id)).toEqual([ids.keeperDe]);
    // The German title finds the English edition when only English is wanted
    const en = await otherTitleHits(fixture.prisma, translated, { language: "en" });
    expect(en.translatedTitle.map((h) => h.id)).toEqual([ids.keeperEn]);
    expect((await otherTitleHits(fixture.prisma, translated, {})).translatedTitle).toEqual([]);
  });
});
