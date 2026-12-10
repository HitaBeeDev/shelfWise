import { randomUUID } from "node:crypto";

import request from "supertest";

import { setup } from "./admin-catalog.fixture.js";

describe("admin catalog (database) · edition details", () => {
  const fixture = setup();
  const { key, authorIds, bookInput, productIds, workIds } = fixture;

  it("guards every admin route until auth exists", async () => {
    await request(fixture.app.getHttpServer()).post("/api/v1/admin/works").send({}).expect(401);
    await request(fixture.app.getHttpServer())
      .delete(`/api/v1/admin/books/${randomUUID()}`)
      .expect(401);
  });

  it("★ stores edition details as given, clears them, and the database refuses nonsense (CHECKLIST 25.1)", async () => {
    const author = await fixture.authors.createAuthor({ name: `${key} Clara Edition`, bio: null });
    authorIds.push(author.id);
    const book = await fixture.editor.createBook(
      bookInput(author.id, {
        editionFeatures: ["largePrint", "signed"],
        dimensions: { heightMm: 215, widthMm: 135, depthMm: 28 },
        weightGrams: 480,
        readingAgeMin: 12,
        editorialReviews: [
          { quote: "Ein Meisterwerk.", source: "Die Zeit", url: "https://www.zeit.de/x" },
        ],
      }),
    );
    productIds.push(book.id);
    workIds.push(book.workId);
    expect(book).toMatchObject({
      editionFeatures: ["largePrint", "signed"],
      dimensions: { heightMm: 215, widthMm: 135, depthMm: 28 },
      weightGrams: 480,
      readingAgeMin: 12,
      editorialReviews: [
        { quote: "Ein Meisterwerk.", source: "Die Zeit", url: "https://www.zeit.de/x" },
      ],
    });
    expect(
      (await fixture.editor.updateBook(book.id, { editorialReviews: [] })).editorialReviews,
    ).toEqual([]);
    // A partial update leaves the rest alone; null clears.
    expect(await fixture.editor.updateBook(book.id, { weightGrams: 500 })).toMatchObject({
      weightGrams: 500,
      dimensions: { heightMm: 215, widthMm: 135, depthMm: 28 },
    });
    expect(
      await fixture.editor.updateBook(book.id, { dimensions: null, editionFeatures: [] }),
    ).toMatchObject({
      dimensions: null,
      editionFeatures: [],
      readingAgeMin: 12,
    });
    // Half a size, or an impossible weight or age, never gets in, whoever writes.
    await expect(
      fixture.prisma.product.update({ where: { id: book.id }, data: { heightMm: 200 } }),
    ).rejects.toThrow();
    await expect(
      fixture.prisma.product.update({ where: { id: book.id }, data: { weightGrams: 50_000 } }),
    ).rejects.toThrow();
    await expect(
      fixture.prisma.product.update({ where: { id: book.id }, data: { readingAgeMin: 30 } }),
    ).rejects.toThrow();
  });
});
