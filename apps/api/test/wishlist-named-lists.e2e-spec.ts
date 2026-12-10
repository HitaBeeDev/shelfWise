import { setup } from "./wishlist.fixture.js";

describe("wishlist (database) · named lists", () => {
  const fixture = setup();
  const { create, api, itemsPath, paperback, heart, hardcover, main, lists, other, reader } =
    fixture;

  it("★ named lists: unique names, notes, moving (merging), and the heart removes from all", async () => {
    const gifts = await create("Gifts for Tom");
    await api().post("/api/v1/account/wishlists").send({ name: " gifts for tom " }).expect(409);
    await api()
      .post(itemsPath(gifts.id))
      .send({ productId: paperback, note: " Hardcover? " })
      .expect(204);
    await heart(paperback);
    await heart(hardcover);
    const mainId = (await main()).id;
    expect((await lists()).map((l) => l.name)).toEqual(["Wishlist", "Gifts for Tom"]);
    expect((await lists())[1]!.items[0]!.note).toBe("Hardcover?");

    // Notes: set, then "" clears.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ note: "For the train" })
      .expect(204);
    expect((await main()).items.find((i) => i.book.id === hardcover)!.note).toBe("For the train");
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ note: "" })
      .expect(204);
    expect((await main()).items.find((i) => i.book.id === hardcover)!.note).toBeNull();

    // Move hardcover to Gifts; move paperback onto Gifts too, where it is already: merged,
    // the note there stays.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ moveTo: gifts.id })
      .expect(204);
    await api()
      .patch(`${itemsPath(mainId)}/${paperback}`)
      .send({ moveTo: gifts.id })
      .expect(204);
    const after = await lists();
    expect(after[0]!.items).toEqual([]);
    expect(after[1]!.items.map((i) => [i.book.id, i.note])).toEqual([
      [hardcover, null],
      [paperback, "Hardcover?"],
    ]);
    await api()
      .patch(`${itemsPath(mainId)}/${paperback}`)
      .send({ note: "x" })
      .expect(404);

    // The heart takes a book off every list.
    await heart(paperback);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(204);
    expect((await lists()).flatMap((l) => l.items.map((i) => i.book.id))).toEqual([hardcover]);

    // Rename, delete; the main list can't go.
    await api().patch(`/api/v1/account/wishlists/${gifts.id}`).send({ name: "Tom" }).expect(200);
    await api().delete(`/api/v1/account/wishlists/${mainId}`).expect(409);
    await api().delete(`/api/v1/account/wishlists/${gifts.id}`).expect(204);
    await api().delete(`/api/v1/account/wishlists/${gifts.id}`).expect(204);
    expect((await lists()).map((l) => l.name)).toEqual(["Wishlist"]);
  });

  it("is per reader: another reader's list is a 404, and lists go with the account", async () => {
    const mine = await create("Mine");
    fixture.signedIn = other;
    await api().post(itemsPath(mine.id)).send({ productId: paperback }).expect(404);
    await api().patch(`/api/v1/account/wishlists/${mine.id}`).send({ shared: true }).expect(404);
    await api().delete(`/api/v1/account/wishlists/${mine.id}`).expect(204); // idempotent no-op
    fixture.signedIn = reader;
    expect((await lists()).map((l) => l.name)).toContain("Mine");
    // Moving to someone else's list is refused too.
    await heart(paperback);
    const otherList = await fixture.prisma.wishlist.create({
      data: { userId: other, name: "Theirs" },
      select: { id: true },
    });
    await api()
      .patch(`${itemsPath((await main()).id)}/${paperback}`)
      .send({ moveTo: otherList.id })
      .expect(404);
  });
});
