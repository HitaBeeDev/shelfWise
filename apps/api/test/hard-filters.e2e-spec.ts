import { hardViolations } from "../src/modules/search/hard-violations.js";
import { setup } from "./hard-filters.fixture.js";

describe("hard filters (database) · database constraints", () => {
  const fixture = setup();
  const { query, matching, authorId, ids, workId, hard } = fixture;

  it("returns only the book on every limit: never €16, 250 pages, English, sold out …", async () => {
    expect(query.hard).toMatchObject({ priceMaxCents: 1500, pagesMax: 200, language: "de" });
    expect(await matching({ authorId })).toEqual([ids.onEveryLimit]);
  });

  it("never returns the 'like X' work, even when it's the only match", async () => {
    expect(await matching({ authorId, excludeWorkIds: [workId] })).toEqual([]);
  });

  it("agrees with hardViolations() on every book", async () => {
    const rows = await fixture.prisma.product.findMany({
      where: { id: { in: Object.values(ids) } },
      select: {
        id: true,
        isActive: true,
        stock: true,
        priceCents: true,
        pages: true,
        language: true,
        publishedYear: true,
        format: true,
        workId: true,
        genre: { select: { slug: true, parent: { select: { slug: true } } } },
        authors: { select: { authorId: true } },
      },
    });
    const inSql = new Set(await matching({ authorId }));
    for (const row of rows) {
      const violations = hardViolations(
        {
          ...row,
          genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
          authorIds: row.authors.map((a) => a.authorId),
        },
        hard,
        { authorId },
      );
      expect({ id: row.id, shown: inSql.has(row.id) }).toEqual({
        id: row.id,
        shown: violations.length === 0,
      });
    }
  });
});
