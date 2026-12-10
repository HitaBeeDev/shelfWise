import { bookDetailSchema } from "@shelfwise/shared";
import request from "supertest";

import { setupBooks } from "./books.fixture.js";

describe("book edition details", () => {
  const fixture = setupBooks();
  const { key, ids, parentId, workId, authorId } = fixture;

  // First in this block: the API caches book pages, and this one changes the data.
  it("★ shows the work's awards and the edition's review quotes, and the database keeps them lists (CHECKLIST 25.1)", async () => {
    const awards = [{ name: "Hugo Award for Best Novel", result: "won", year: 1986 }];
    const reviews = [{ quote: "Gripping.", source: "The Guardian", url: null }];
    await fixture.prisma.work.update({ where: { id: workId }, data: { awards } });
    await fixture.prisma.product.update({
      where: { id: ids[0] },
      data: { editorialReviews: reviews },
    });
    try {
      const response = await request(fixture.app.getHttpServer())
        .get(`/api/v1/books/${key}-0`)
        .expect(200);
      const book = bookDetailSchema.parse(response.body);
      expect(book.awards).toEqual(awards);
      expect(book.editorialReviews).toEqual(reviews);
      await expect(
        fixture.prisma.work.update({ where: { id: workId }, data: { awards: { name: "x" } } }),
      ).rejects.toThrow();
      await expect(
        fixture.prisma.product.update({
          where: { id: ids[0] },
          data: { editorialReviews: "great" },
        }),
      ).rejects.toThrow();
    } finally {
      await fixture.prisma.work.update({ where: { id: workId }, data: { awards: [] } });
      await fixture.prisma.product.update({
        where: { id: ids[0] },
        data: { editorialReviews: [] },
      });
    }
  });

  it("returns the edition with authors, genre, cover, rating and other active editions", async () => {
    const response = await request(fixture.app.getHttpServer())
      .get(`/api/v1/books/${key}-0`)
      .expect(200);
    const book = bookDetailSchema.parse(response.body);
    expect(book).toMatchObject({
      id: ids[0],
      coverUrl: "https://example.com/cover.jpg",
      genre: { id: parentId, slug: key },
      authors: [
        { author: { id: authorId, slug: key, name: "Test Author" }, role: "AUTHOR", position: 0 },
      ],
      ratingAvg: 4.5,
      ratingCount: 10,
      work: { id: workId, title: "Test Work" },
    });
    // Out-of-stock editions are listed; the inactive one and this one are not.
    expect(book.otherEditions.map((e) => e.id).sort()).toEqual([ids[1], ids[2]].sort());
    expect(response.body).not.toHaveProperty("isActive");
    expect(response.body).not.toHaveProperty("searchVector");
  });

  it.each([`${key}-3`, "missing-book"])("404s for %s", async (slug) => {
    await request(fixture.app.getHttpServer()).get(`/api/v1/books/${slug}`).expect(404);
  });
});
