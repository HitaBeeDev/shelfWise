import { randomUUID } from "node:crypto";

import { setup } from "./wishlist.fixture.js";

describe("wishlist (database) · main list", () => {
  const fixture = setup();
  const { api, heart, paperback, reader, withdrawn, lists, hardcover, other, main } = fixture;

  it("signed-in only; unknown and withdrawn books are a 404", async () => {
    fixture.signedIn = null;
    await api().get("/api/v1/account/wishlists").expect(401);
    await heart(paperback).expect(401);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(401);
    await api().post("/api/v1/account/wishlists").send({ name: "X" }).expect(401);
    fixture.signedIn = reader;
    await heart(randomUUID()).expect(404);
    await heart("nope").expect(404);
    await heart(withdrawn).expect(404);
  });

  it("the heart saves to a main list made on first use, newest first, idempotently", async () => {
    expect(await lists()).toEqual([]);
    await heart(paperback).expect(204);
    await heart(hardcover).expect(204);
    await heart(paperback).expect(204);
    const [list] = await lists();
    expect(list).toMatchObject({ name: "Wishlist", isDefault: true, shareToken: null });
    expect(list!.items.map((i) => [i.book.id, i.book.priceCents, i.note])).toEqual([
      [hardcover, 2000, null],
      [paperback, 1000, null],
    ]);
    // Two first saves at once still make one main list.
    fixture.signedIn = other;
    await Promise.all([heart(paperback), heart(hardcover)]);
    expect((await lists()).filter((l) => l.isDefault)).toHaveLength(1);
  });

  it("hides a book once it's withdrawn", async () => {
    await heart(paperback);
    await fixture.prisma.product.update({ where: { id: paperback }, data: { isActive: false } });
    try {
      expect((await main()).items).toEqual([]);
    } finally {
      await fixture.prisma.product.update({ where: { id: paperback }, data: { isActive: true } });
    }
  });
});
