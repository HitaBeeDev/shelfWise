import { randomUUID } from "node:crypto";

import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { setup } from "./recently-viewed.fixture.js";

describe("recently viewed (database) · privacy settings", () => {
  const fixture = setup();
  const { api, books, state, update, reader, other } = fixture;

  it("signed-in only", async () => {
    fixture.signedIn = null;
    await api().get("/api/v1/account/recently-viewed").expect(401);
    await api()
      .patch("/api/v1/account/recently-viewed")
      .send({ add: [books[0]] })
      .expect(401);
    await api().delete("/api/v1/account/recently-viewed").expect(401);
  });

  it("keeps nothing while switched off", async () => {
    expect(await state()).toEqual({ remembering: false, productIds: [] });
    expect(await update({ add: [books[0]] })).toEqual({ remembering: false, productIds: [] });
    expect(await fixture.prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(0);
  });

  it("switching on merges the browser's list (newest first, junk skipped)", async () => {
    expect(
      await update({ remembering: true, add: [books[1], "not-an-id", randomUUID(), books[0]] }),
    ).toEqual({ remembering: true, productIds: [books[1], books[0]] });
  });

  it("opening a book again moves it to the front; only the newest are kept", async () => {
    await update({ add: [books[0]] });
    expect((await state()).productIds.slice(0, 2)).toEqual([books[0], books[1]]);

    for (const id of books.slice(2)) await update({ add: [id] });
    const { productIds } = await state();
    expect(productIds).toHaveLength(RECENTLY_VIEWED_MAX);
    expect(productIds[0]).toBe(books.at(-1));
    expect(productIds).not.toContain(books[1]); // the oldest fell off
    expect(await fixture.prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(
      RECENTLY_VIEWED_MAX,
    );
  });

  it("each reader's list is their own", async () => {
    fixture.signedIn = other;
    expect(await state()).toEqual({ remembering: false, productIds: [] });
  });

  it("clear forgets the books but keeps the switch; off deletes everything", async () => {
    await api().delete("/api/v1/account/recently-viewed").expect(204);
    expect(await state()).toEqual({ remembering: true, productIds: [] });

    await update({ add: [books[2]] });
    expect(await update({ remembering: false })).toEqual({ remembering: false, productIds: [] });
    expect(await fixture.prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(0);
  });
});
