import { shelfImportResultSchema } from "@shelfwise/shared";

import { setup } from "./bookshelf.fixture.js";

describe("bookshelf (database) · imports", () => {
  const { add, paperback, api, path, isbns, shelf, otherBook } = setup();

  it("★ import: shop ISBNs match, the rest come from elsewhere, existing books keep their data", async () => {
    const mine = await add({ productId: paperback, status: "READING", rating: 5 });
    const row = {
      pages: null,
      owned: false,
      startedOn: null,
      finishedOn: null,
      rating: null,
      notes: null,
      tags: [],
    };
    const result = shelfImportResultSchema.parse(
      (
        await api()
          .post(`${path}/import`)
          .send({
            rows: [
              // The hardcover: same title as the paperback on the shelf → merged, not added.
              {
                ...row,
                title: "BS 1",
                author: "A",
                isbn: isbns[1],
                status: "READ",
                rating: 2,
                tags: ["imported"],
              },
              {
                ...row,
                title: "BS other",
                author: "A",
                isbn: isbns[2],
                status: "READ",
                finishedOn: "2024-05-01",
              },
              { ...row, title: "Elsewhere", author: "Someone", isbn: null, status: "WANT_TO_READ" },
              // The same book again, spelled differently: merged into the row above.
              {
                ...row,
                title: "elsewhere ",
                author: "SOMEONE",
                isbn: null,
                status: null,
                owned: true,
              },
            ],
          })
          .expect(200)
      ).body,
    );
    expect(result).toEqual({ added: 2, merged: 2, matched: 2, skipped: 0 });
    const { entries } = await shelf();
    expect(entries).toHaveLength(3);
    expect(entries.find((e) => e.id === mine.id)).toMatchObject({
      status: "READING",
      rating: 5,
      tags: ["imported"],
    });
    expect(entries.find((e) => e.book?.id === otherBook)).toMatchObject({
      status: "READ",
      finishedOn: "2024-05-01",
      currentPage: 300,
    });
    expect(entries.find((e) => e.title === "Elsewhere")).toMatchObject({
      status: "WANT_TO_READ",
      owned: true,
    });

    // Importing the same file again changes nothing.
    await api()
      .post(`${path}/import`)
      .send({ rows: [{ ...row, title: "Elsewhere", author: "Someone", isbn: null, status: null }] })
      .expect(200);
    expect((await shelf()).entries).toHaveLength(3);
  });
});
