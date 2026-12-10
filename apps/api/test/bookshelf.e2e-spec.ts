import { randomUUID } from "node:crypto";

import { setup } from "./bookshelf.fixture.js";

describe("bookshelf (database) · visibility", () => {
  const fixture = setup();
  const {
    api,
    path,
    paperback,
    reader,
    withdrawn,
    add,
    other,
    shelf,
    patch,
    buy,
    otherBook,
    bookInfo,
    hardcover,
    year,
    tag,
  } = fixture;

  it("signed-in only, private per reader; unknown and withdrawn books are a 404", async () => {
    fixture.signedIn = null;
    await api().get(path).expect(401);
    await api().post(path).send({ productId: paperback }).expect(401);
    fixture.signedIn = reader;
    await api().post(path).send({ productId: randomUUID() }).expect(404);
    await api().post(path).send({ productId: withdrawn }).expect(404);
    await api().post(path).send({ title: "Only a title" }).expect(400);
    const entry = await add({ productId: paperback, status: "WANT_TO_READ" });
    fixture.signedIn = other;
    expect((await shelf()).entries).toEqual([]);
    await patch(entry.id, { status: "READ" }).expect(404);
    await api().delete(`${path}/${entry.id}`).expect(204);
    fixture.signedIn = reader;
    expect((await shelf()).entries).toHaveLength(1);
  });

  it("★ buying isn't reading; 'you already own this' from paid orders of any edition", async () => {
    await buy(paperback);
    await buy(otherBook, "CANCELLED");
    // An order puts nothing on the shelf.
    expect((await shelf()).entries).toEqual([]);
    // Any edition of the title counts, cancelled orders don't.
    const info = await bookInfo(hardcover);
    expect(info.entry).toBeNull();
    expect(info.purchases).toEqual([expect.objectContaining({ productId: paperback })]);
    expect((await bookInfo(otherBook)).purchases).toEqual([]);
    // On the shelf it says "bought here", still without a status.
    const entry = await add({ productId: hardcover });
    expect(entry).toMatchObject({ bought: true, status: null, owned: false });
    expect((await bookInfo(paperback)).entry?.id).toBe(entry.id);
    fixture.signedIn = other;
    expect((await bookInfo(paperback)).purchases).toEqual([]);
  });

  it("gone with the account", async () => {
    await add({ productId: paperback });
    await api().post(`${path}/goals`).send({ year, target: 5 }).expect(204);
    fixture.signedIn = other;
    await add({ productId: paperback });
    await fixture.prisma.user.delete({ where: { id: other } });
    expect(await fixture.prisma.shelfEntry.count({ where: { userId: other } })).toBe(0);
    await fixture.prisma.user.create({
      data: { id: other, email: `bs-${tag}-2@example.test`, name: "O" },
    });
    expect(await fixture.prisma.shelfEntry.count({ where: { userId: reader } })).toBe(1);
  });
});
