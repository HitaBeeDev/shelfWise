import { LikeBookFinder } from "../src/modules/search/like-book.service.js";
import { setup } from "./search-like.fixture.js";

describe("like X lookup (database) · title resolution", () => {
  const fixture = setup();
  const { key, ids, workId, workToken, extra, shortTitle, shortWord } = fixture;

  it("finds a typo'd title and returns its stored vector and work", async () => {
    const found = await fixture.app.get(LikeBookFinder).find(`Zqx${key} The Hobit`);
    expect(found?.book).toMatchObject({ id: ids.hobbit, workId });
    expect(found?.embedding[0]).toBeCloseTo(1, 6);
    const query = await fixture.vectors.build({ likeText: `Zqx${key} Hobbit`, semanticText: "" });
    expect(query.excludeWorkIds).toContain(workId);
    expect(query.vector?.[0]).toBeCloseTo(1, 6);
  });

  it.each([
    ["an inactive book", "The Silmarillion"],
    ["a book whose vector is from an old model", "Farmer Giles"],
  ])("never resolves to %s", async (_why, title) => {
    expect(await fixture.app.get(LikeBookFinder).find(`Zqx${key} ${title}`)).toBeNull();
  });

  it("★ finds a translated edition by its work's original title (like Dune → Der Wüstenplanet)", async () => {
    const found = await fixture.app.get(LikeBookFinder).find(`Dune${workToken}`);
    expect(found?.book).toMatchObject({
      id: extra.translated,
      title: `Zqx${key} Der Wüstenplanet`,
    });
  });

  it("★ matches a short title only exactly, never as a word inside a longer one", async () => {
    expect((await fixture.app.get(LikeBookFinder).find(shortTitle))?.book.id).toBe(extra.short);
    expect((await fixture.app.get(LikeBookFinder).find(shortTitle.toLowerCase()))?.book.id).toBe(
      extra.short,
    );
    expect(await fixture.app.get(LikeBookFinder).find(shortWord)).toBeNull(); // only inside "All the Light … Cannot See"
    // A trailing full stop on the title (the German "Es.") doesn't stop an exact match.
    await fixture.prisma.product.update({
      where: { id: extra.short },
      data: { title: `${shortTitle}.` },
    });
    expect((await fixture.app.get(LikeBookFinder).find(shortTitle))?.book.id).toBe(extra.short);
  });
});
