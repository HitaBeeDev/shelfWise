import { buildSitemap } from "./sitemap.service.js";

describe("sitemap", () => {
  const at = (day: number) => new Date(Date.UTC(2026, 10, day));

  it("lists each author and series once, dated by its newest edition, all sorted by slug", () => {
    const sitemap = buildSitemap([
      {
        slug: "heir-of-fire",
        updatedAt: at(3),
        authorSlugs: ["sarah-j-maas"],
        seriesSlug: "throne-of-glass",
      },
      {
        slug: "throne-of-glass",
        updatedAt: at(9),
        authorSlugs: ["sarah-j-maas"],
        seriesSlug: "throne-of-glass",
      },
      {
        slug: "good-omens",
        updatedAt: at(5),
        authorSlugs: ["terry-pratchett", "neil-gaiman"],
        seriesSlug: null,
      },
    ]);
    expect(sitemap).toEqual({
      books: [
        { slug: "good-omens", updatedAt: at(5).toISOString() },
        { slug: "heir-of-fire", updatedAt: at(3).toISOString() },
        { slug: "throne-of-glass", updatedAt: at(9).toISOString() },
      ],
      authors: [
        { slug: "neil-gaiman", updatedAt: at(5).toISOString() },
        { slug: "sarah-j-maas", updatedAt: at(9).toISOString() },
        { slug: "terry-pratchett", updatedAt: at(5).toISOString() },
      ],
      series: [{ slug: "throne-of-glass", updatedAt: at(9).toISOString() }],
    });
  });

  it("is empty without active books", () => {
    expect(buildSitemap([])).toEqual({ books: [], authors: [], series: [] });
  });
});
