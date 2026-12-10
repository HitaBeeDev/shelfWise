import { GENRES } from "./genres.ts";
import { slugify, uniqueSlugs } from "./slugs.ts";

describe("genres", () => {
  // That they cover every genre the pipeline assigns: scripts/catalog-plan.test.ts.
  it("nest one level deep under existing parents", () => {
    const parents = new Set(GENRES.filter((g) => g.parent === null).map((g) => g.slug));
    for (const genre of GENRES.filter((g) => g.parent !== null)) {
      expect(parents).toContain(genre.parent);
    }
  });
});

describe("slugs", () => {
  it("transliterate German letters and drop accents", () => {
    expect(slugify("Der große Gatsby")).toBe("der-grosse-gatsby");
    expect(slugify("Ängste & Träume – Teil 2")).toBe("aengste-traeume-teil-2");
    expect(slugify("Les Misérables")).toBe("les-miserables");
  });

  it("romanise Cyrillic instead of dropping the title, and stay at most 80 characters", () => {
    expect(slugify("Мы paperback en")).toBe("my-paperback-en");
    expect(slugify("Мастер и Маргарита")).toBe("master-i-margarita");
    const long = slugify("word ".repeat(40));
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(slugify("!!!")).toBe(""); // callers fall back to "untitled" / "book"
  });

  it("stay unique and stable for the same input", () => {
    const items = ["It", "It", "It"];
    const run = () => [
      ...uniqueSlugs(
        items.map((title, i) => ({ title, i })),
        (item) => slugify(item.title),
        (item, attempt) => `${item.i}-${attempt}`,
      ).values(),
    ];
    expect(run()).toEqual(["it", "it-1-1", "it-2-1"]);
    expect(run()).toEqual(run());
  });
});
