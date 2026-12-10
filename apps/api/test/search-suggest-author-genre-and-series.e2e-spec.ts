import { setup } from "./search-suggest.fixture.js";

describe("search suggestions (e2e) · author genre and series", () => {
  const { suggest, word, authors, ids, genreId, tag } = setup();

  it("suggests an author by a later word or a typo, and fills the books with theirs", async () => {
    const byWord = await suggest(word("kranich").slice(0, -3)); // typed so far
    expect(byWord.authors.map((a) => a.id)).toEqual([authors.author]);

    const typo = word("kranich").replace("kranich", "krainch"); // swapped letters
    const byTypo = await suggest(typo);
    expect(byTypo.authors.map((a) => a.id)).toEqual([authors.author]);
    expect(byTypo.books.map((b) => b.id)).toEqual(
      expect.arrayContaining([ids.hardcover, ids.laterWord, ids.midWord]),
    );
    expect(byTypo.books.map((b) => b.id)).not.toContain(ids.withdrawn);
  });

  it("doesn't suggest someone credited only as translator", async () => {
    const { authors: found } = await suggest(word("wendel"));
    expect(found).toEqual([]);
  });

  it("suggests a genre with books by a word of its name, never an empty one", async () => {
    const { genres } = await suggest(word("verse").slice(0, -2));
    expect(genres).toEqual([{ id: genreId, slug: `sg-${tag}`, name: `Lyric ${word("verse")}` }]);
  });

  it("★ suggests a series' books in series order by a word of its name", async () => {
    // book 1 (the Road), then book 2 (the Garden: one edition, the more rated hardcover)
    expect((await suggest(word("ember"))).books.map((b) => b.id)).toEqual([
      ids.laterWord,
      ids.hardcover,
    ]);
  });
});
