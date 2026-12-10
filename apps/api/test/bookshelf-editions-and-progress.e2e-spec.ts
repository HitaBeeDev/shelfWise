import { shelfEntrySchema } from "@shelfwise/shared";

import { setup } from "./bookshelf.fixture.js";

describe("bookshelf (database) · editions and progress", () => {
  const { add, paperback, api, path, hardcover, patch, today, otherBook, shelf } = setup();

  it("★ statuses fill dates; progress, private rating, notes and tags; one entry per title", async () => {
    const entry = await add({ productId: paperback, status: "WANT_TO_READ" });
    expect(entry).toMatchObject({ title: "BS 0", pages: 300, inShop: true, startedOn: null });
    await api().post(path).send({ productId: hardcover }).expect(409); // same title

    let next = shelfEntrySchema.parse(
      (await patch(entry.id, { status: "READING" }).expect(200)).body,
    );
    expect(next).toMatchObject({ status: "READING", startedOn: today, finishedOn: null });
    await patch(entry.id, { currentPage: 301 }).expect(400);
    next = shelfEntrySchema.parse(
      (
        await patch(entry.id, {
          currentPage: 120,
          rating: 4,
          notes: "  Slow start  ",
          tags: ["Book Club", "book club", " Classics "],
        }).expect(200)
      ).body,
    );
    expect(next).toMatchObject({
      currentPage: 120,
      rating: 4,
      notes: "Slow start",
      tags: ["book club", "classics"],
    });

    // Another edition of the same title: pages follow it. A different title is refused.
    next = shelfEntrySchema.parse(
      (await patch(entry.id, { productId: hardcover }).expect(200)).body,
    );
    expect(next).toMatchObject({ book: { id: hardcover }, pages: 320 });
    await patch(entry.id, { productId: otherBook }).expect(400);
    await patch(entry.id, { title: "Renamed" }).expect(400);

    next = shelfEntrySchema.parse((await patch(entry.id, { status: "READ" }).expect(200)).body);
    expect(next).toMatchObject({ finishedOn: today, currentPage: 320 });
    await patch(entry.id, { startedOn: "2099-01-01" }).expect(400);
    await patch(entry.id, { finishedOn: "2000-01-01" }).expect(400); // before the start
    await patch(entry.id, { notes: "", rating: null }).expect(200);
    expect((await shelf()).entries[0]).toMatchObject({ notes: null, rating: null });
    expect((await shelf()).tags).toEqual(["book club", "classics"]);
  });

  it("★ books from elsewhere: typed in, owned, ISBN-10 stored as 13; edited freely", async () => {
    const entry = await add({
      title: "The Road",
      author: "Cormac McCarthy",
      isbn: "0-307-26543-9",
      pages: 287,
      owned: true,
    });
    expect(entry).toMatchObject({
      book: null,
      inShop: false,
      isbn: "9780307265432",
      owned: true,
      status: null,
      bought: false,
    });
    await api().post(path).send({ title: "X", author: "Y", isbn: "123" }).expect(400);
    const next = shelfEntrySchema.parse(
      (await patch(entry.id, { pages: 300, status: "READ", startedOn: "2025-03-01" }).expect(200))
        .body,
    );
    expect(next).toMatchObject({ pages: 300, currentPage: 300, startedOn: "2025-03-01" });
    await patch(entry.id, { productId: paperback }).expect(400);
  });
});
