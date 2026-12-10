import { setup } from "./personal-shelves.fixture.js";

describe("personal shelves (database) · recommendations", () => {
  const fixture = setup();
  const { shelves, book, summary, reader, api, tag } = fixture;

  it("a guest gets only the viewed shelf, and nothing without views", async () => {
    expect(await shelves()).toEqual({ shelves: [] });
    const body = await shelves([book.viewed!, "not-a-uuid"]);
    expect(body.shelves.map((s) => s.kind)).toEqual(["SIMILAR_TO_VIEWED", "RECENTLY_VIEWED"]);
    expect(summary(body)).toEqual({
      SIMILAR_TO_VIEWED: [["nearViewed", { type: "viewed", title: "PS viewed" }]],
      RECENTLY_VIEWED: [["viewed", { type: "recent" }]],
    });
  });

  it("a reader gets series, authors, viewed and picked-for-you shelves, each work once", async () => {
    fixture.signedIn = reader;
    // Signed in, the browser's list is ignored: only the account's (opt-in) counts.
    expect((await shelves([book.viewed!])).shelves.map((s) => s.kind)).not.toContain(
      "SIMILAR_TO_VIEWED",
    );
    await api()
      .patch("/api/v1/account/recently-viewed")
      .send({ remembering: true, add: [book.viewed!] })
      .expect(200);
    const body = await shelves();
    expect(body.shelves.map((s) => s.kind)).toEqual([
      "NEXT_IN_SERIES",
      "MORE_BY_AUTHORS",
      "SIMILAR_TO_VIEWED",
      "PICKED_FOR_YOU",
      "RECENTLY_VIEWED",
    ]);
    expect(summary(body)).toEqual({
      // Book 2, not 3; the in-stock German edition over the sold-out English one.
      NEXT_IN_SERIES: [["s2de", { type: "series", series: `Saga ${tag}`, position: 2 }]],
      // Book 2 is already on the series shelf; the bought book 1 never shows.
      MORE_BY_AUTHORS: expect.arrayContaining([
        ["s3", { type: "author", author: { slug: `ps-${tag}-a`, name: "Author A" } }],
        ["byA", { type: "author", author: { slug: `ps-${tag}-a`, name: "Author A" } }],
      ]) as unknown,
      SIMILAR_TO_VIEWED: [["nearViewed", { type: "viewed", title: "PS viewed" }]],
      PICKED_FOR_YOU: [["nearBought", { type: "liked", title: "PS s1" }]],
      RECENTLY_VIEWED: [["viewed", { type: "recent" }]],
    });
    const ids = body.shelves
      .filter((s) => s.kind !== "RECENTLY_VIEWED")
      .flatMap((s) => s.books.map((b) => b.book.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(book.s1);
    expect(ids).not.toContain(book.unrelated);
  });

  it("a low rating turns an author off and pushes similar books away", async () => {
    fixture.signedIn = reader;
    const review = await fixture.prisma.review.create({
      data: { userId: reader, productId: book.s1!, rating: 1, body: "Not for me." },
    });
    try {
      const body = summary(await shelves());
      expect(body.MORE_BY_AUTHORS).toBeUndefined();
      expect(body.PICKED_FOR_YOU).toBeUndefined();
      expect(body.NEXT_IN_SERIES).toHaveLength(1); // they still own book 1
    } finally {
      await fixture.prisma.review.delete({ where: { id: review.id } });
    }
  });
});
