import { bookDetailSchema } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./admin-catalog.fixture.js";

describe("admin catalog (database) · access and lifecycle", () => {
  const fixture = setup();
  const { key, authorIds, bookInput, productIds, workIds, queuedFor } = fixture;

  it("creates, edits, renames and deactivates a book", async () => {
    const author = await fixture.authors.createAuthor({ name: `${key} Anna Müller`, bio: null });
    const translator = await fixture.authors.createAuthor({ name: `${key} Ben Ott`, bio: "Bio" });
    authorIds.push(author.id, translator.id);
    expect(author.slug).toBe(`${key}-anna-mueller`);

    const input = bookInput(author.id);
    const book = await fixture.editor.createBook(input);
    productIds.push(book.id);
    workIds.push(book.workId);
    expect(book).toMatchObject({
      slug: `${key}-laecheln-paperback`,
      isbn: input.isbn,
      authorNames: author.name,
      lowStockThreshold: 1,
      isActive: true,
      outOfPrint: false,
      customCover: null,
    });

    // A new book has no vector yet: one job. A price edit leaves the text alone.
    expect(await queuedFor(book.id)).toHaveLength(1);
    await fixture.editor.updateBook(book.id, { priceCents: 1300 });
    expect(await queuedFor(book.id)).toHaveLength(1);
    await fixture.editor.updateBook(book.id, { description: "A new description" });
    expect(await queuedFor(book.id)).toHaveLength(2);

    // Same title and format again: the slug falls back to the ISBN's last 4 digits.
    const work = await fixture.works.createWork({
      title: `${key} work 2`,
      firstPublishedYear: 1987,
    });
    workIds.push(work.id);
    const twin = await fixture.editor.createBook(bookInput(author.id, { work: { id: work.id } }));
    productIds.push(twin.id);
    expect(twin.slug).toMatch(new RegExp(`^${key}-laecheln-paperback-\\d{4}$`));
    expect(twin.workId).toBe(work.id);

    await expect(
      fixture.editor.createBook(bookInput(author.id, { isbn: input.isbn })),
    ).rejects.toMatchObject({ status: 409 });

    const cover = { url: "https://example.com/c.jpg", publicId: `${key}-cover`, alt: "Cover" };
    const edited = await fixture.editor.updateBook(book.id, {
      priceCents: 1400,
      authors: [
        { authorId: author.id, role: "AUTHOR" },
        { authorId: translator.id, role: "TRANSLATOR" },
      ],
      customCover: cover,
    });
    expect(edited).toMatchObject({
      slug: book.slug,
      priceCents: 1400,
      authorNames: `${author.name}, ${translator.name}`,
      customCover: cover,
      coverUrl: cover.url,
    });
    expect(edited.authors.map((a) => a.role)).toEqual(["AUTHOR", "TRANSLATOR"]);

    await fixture.authors.updateAuthor(translator.id, { name: `${key} Ben Otto` });
    expect((await fixture.books.getBook(book.id)).authorNames).toBe(
      `${author.name}, ${key} Ben Otto`,
    );

    expect(
      (await fixture.editor.updateBook(book.id, { customCover: null })).customCover,
    ).toBeNull();

    // Out of print: set and cleared by staff, shown on the public page.
    expect((await fixture.editor.updateBook(book.id, { outOfPrint: true })).outOfPrint).toBe(true);
    const page = await request(fixture.app.getHttpServer())
      .get(`/api/v1/books/${book.slug}`)
      .expect(200);
    expect(bookDetailSchema.parse(page.body).outOfPrint).toBe(true);
    expect((await fixture.editor.updateBook(book.id, { outOfPrint: false })).outOfPrint).toBe(
      false,
    );

    await request(fixture.app.getHttpServer()).get(`/api/v1/books/${book.slug}`).expect(200);
    await fixture.books.deactivateBook(book.id);
    expect((await fixture.books.getBook(book.id)).isActive).toBe(false);
    await request(fixture.app.getHttpServer()).get(`/api/v1/books/${book.slug}`).expect(404);
  });
});
